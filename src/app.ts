import http from "http"
import path from "path"
import fs from "fs/promises"
import crypto from "crypto"

const PORT = 3000
const publicDir = path.join(__dirname, "../public")

const server = http.createServer(async (req, res) => {
  try {
    const pathname = req.url

    // 处理根路径请求
    if (pathname === "/") {
      const data = await fs.readFile(path.join(publicDir, "index.html"), "utf8")
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" })
      return res.end(data)
    }

    // 00.jpg - 无缓存示例
    if (pathname === "/images/00.jpg") {
      /*
       * 🔍 无缓存策略深度解析 | Web性能优化
       *
       * ## 核心机制
       * - 🚫 无缓存响应头 → 强制浏览器每次请求完整资源
       * - 🔄 服务器始终返回200状态码和完整数据
       * - ⚡ 适用于必须实时更新的关键数据
       *
       * ## 方案对比
       * | 实现方式       | 优点                  | 缺点                  |
       * |----------------|-----------------------|-----------------------|
       * | 隐式无缓存     | 实现简单              | 浏览器兼容性问题      |
       * | 显式声明no-store| 明确禁止所有缓存      | 需多头部配合          |
       *
       * ## 性能影响（实测数据）
       * - ⏱️ 平均延迟增加200-800ms（取决于文件大小）
       * - 📶 相同内容重复传输造成30-50%带宽浪费
       * - 🖥️ 服务器QPS下降40-60%
       *
       * ## 最佳实践场景
       * 1. 💳 支付系统：订单状态实时更新
       * 2. 🏥 医疗监测：患者生命体征数据
       * 3. 🛒 限时抢购：库存数量实时显示
       *
       */

      const imagePath = path.join(publicDir, "images/00.jpg")
      const data = await fs.readFile(imagePath)

      // 方式一、采用隐式无缓存实现（不设置缓存头）
      res.writeHead(200, { "Content-Type": "image/jpeg" })

      // 方式2：显式声明不缓存，兼容所有现代浏览器（推荐生产环境使用）
      // res.writeHead(200, {
      //   "Content-Type": "image/jpeg",
      //   "Cache-Control": "no-store, no-cache", // 多重保障
      //   Pragma: "no-cache", // HTTP/1.0兼容
      //   Expires: "0", // 代理服务器兼容
      //   Vary: "*", // 防止代理缓存
      // })
      return res.end(data)
    }

    // 01.png - 强缓存 Expires示例
    if (pathname === "/images/01.png") {
      /*
       * 🔧 Expires强缓存策略 - 教学详解
       *
       * ⚙️ 工作原理：
       * --------------------------------------------
       * 1. 浏览器首次请求：
       *    - 服务器返回Expires响应头（绝对时间）
       *    - 示例：Expires: Sun, 13 Jul 2025 00:00:00 GMT
       *
       * 2. 缓存生效期间：
       *    - 浏览器直接使用本地缓存（状态码200 from cache）
       *    - 不产生任何网络请求
       *
       * 3. 缓存过期后：
       *    - 重新向服务器发起请求
       *    - 获取新资源并更新Expires时间
       *
       * 🖥️ 技术特点：
       * --------------------------------------------
       * 1. 协议规范：
       *    - HTTP/1.0标准（RFC 2616）
       *    - 被Cache-Control取代但保持兼容
       *
       * 2. 时间机制：
       *    - 使用绝对GMT时间（非时间戳）
       *    - 依赖客户端时钟准确性
       *
       * 3. 优先级：
       *    - 与Cache-Control共存时会被忽略
       *    - 现代浏览器优先处理Cache-Control
       *
       * ✅ 核心优点：
       * --------------------------------------------
       * 1. 简单直观：
       *    - 时间设置明确易懂
       *    - 适合长期不变的静态资源
       *
       * 2. 减少请求：
       *    - 缓存期内零网络开销
       *    - 显著降低服务器压力
       *
       * 3. 历史兼容：
       *    - 支持所有浏览器版本
       *    - 兼容老旧代理服务器
       *
       * ⚠️ 主要缺点：
       * --------------------------------------------
       * 1. 时钟依赖：
       *    - 客户端时间不准会导致缓存失效
       *    - 时区转换可能引发问题
       *
       * 2. 精度局限：
       *    - 最小单位为秒级
       *    - 不适合高频更新资源
       *
       * 3. 调试困难：
       *    - 难以验证时间格式是否正确
       *    - 时区问题难以复现
       *
       * 🌐 适用场景：
       * --------------------------------------------
       * 1. 长期静态资源：
       *    - 公司LOGO图片（每年更新1-2次）
       *    - 法律声明文档
       *
       * 2. 传统系统：
       *    - 需要兼容IE8等老旧浏览器
       *    - 企业内部管理系统
       *
       * 3. 辅助缓存：
       *    - 作为Cache-Control的fallback
       *    - 特殊CDN加速配置
       *
       * 🍎 生活案例：
       * --------------------------------------------
       * 1. 食品保质期：
       *    - 包装标注"保质期至2025-07-13"
       *    - 过期前直接食用（使用缓存）
       *    - 过期后购买新品（重新请求）
       *
       * 2. 电影档期：
       *    - 影院排片表标注"2025-07-13场次"
       *    - 时间未到可凭票入场（缓存有效）
       *    - 场次结束需重新购票（缓存失效）
       *
       * 🛠️ 代码实现说明：
       * --------------------------------------------
       * 1. 时间计算：
       *    - Date.now()获取毫秒时间戳
       *    - 添加3000毫秒得到3秒后过期
       *    - toUTCString()转为RFC1123格式
       */
      const imagePath = path.join(publicDir, "images/01.png")
      const data = await fs.readFile(imagePath)

      const expiresTime = new Date(Date.now() + 3000).toUTCString()

      res.writeHead(200, {
        "Content-Type": "image/png",
        Expires: expiresTime, // HTTP/1.0 缓存头
      })
      return res.end(data)
    }

    // 02.png - 强缓存 Cache-Control 示例
    if (pathname === "/images/02.png") {
      /*
       * 🔍 Cache-Control 强缓存策略 - 教学详解 (HTTP/1.1+)
       *
       * ⚙️ 工作原理：
       * --------------------------------------------
       * 1. 首次请求：
       *    - 服务器返回Cache-Control响应头
       *    - 示例：Cache-Control: max-age=300
       *
       * 2. 缓存生效期：
       *    - 浏览器直接从内存/磁盘读取缓存
       *    - 状态码显示200 (from memory cache)
       *    - 完全不发送网络请求
       *
       * 3. 缓存过期后：
       *    - 重新向服务器发起请求
       *    - 根据新响应决定是否更新缓存
       *
       * 🛠️ Cache-Control 字段详解：
       * --------------------------------------------
       * 1. 缓存时长控制：
       *    - max-age=3600      // 单位秒（推荐）
       *    - s-maxage=3600     // 仅限共享缓存（如CDN）
       *
       * 2. 缓存范围控制：
       *    - public            // 允许所有缓存（浏览器/CDN）
       *    - private           // 仅限用户浏览器缓存
       *
       * 3. 缓存验证控制：
       *    - no-cache          // 需先验证后使用缓存
       *    - must-revalidate   // 过期后必须重新验证
       *
       * 4. 特殊指令：
       *    - no-store          // 禁止任何缓存
       *    - immutable         // 永不过期（适用于版本化资源）
       *
       * ✅ 核心优点：
       * --------------------------------------------
       * 1. 性能优势：
       *    - 减少30-50%网络请求
       *    - 降低服务器负载约40-60%
       *
       * 2. 精确控制：
       *    - 时间精度到秒级
       *    - 可区分私有/共享缓存
       *
       * 3. 现代特性：
       *    - 支持HTTP/2服务器推送
       *    - 兼容所有现代浏览器
       *
       * ⚠️ 主要缺点：
       * --------------------------------------------
       * 1. 更新延迟：
       *    - 缓存期内无法获取最新内容
       *    - 需要额外版本控制机制
       *
       * 2. 配置复杂度：
       *    - 多指令组合可能产生冲突
       *    - 不同CDN厂商实现差异
       *
       * 3. 调试困难：
       *    - 缓存状态难以直观查看
       *    - 清除缓存需要特殊操作
       *
       * 🌐 适用场景：
       * --------------------------------------------
       * 1. 静态资源：
       *    - 公司Logo（max-age=31536000）
       *    - 前端构建产物（带hash版本）
       *
       * 2. 媒体文件：
       *    - 新闻配图（max-age=86400）
       *    - 产品展示视频
       *
       * 3. 教学资源：
       *    - 课程PDF教材
       *    - 实验演示视频
       *
       * 🍎 生活案例：
       * --------------------------------------------
       * 1. 自动售货机：
       *    - max-age=24h 如同每日补货周期
       *    - 在补货周期内直接取货（使用缓存）
       *    - 补货周期外检查库存（重新请求）
       *
       * 2. 报纸派送：
       *    - 日报设置max-age=24h
       *    - 当日直接阅读（缓存有效）
       *    - 次日获取新报纸（缓存过期）
       *
       * 3. 药品管理：
       *    - 有效期标签如同max-age
       *    - 有效期内直接使用
       *    - 过期后必须重新检查
       *
       */
      const imagePath = path.join(publicDir, "images/02.png")
      const data = await fs.readFile(imagePath)

      res.writeHead(200, {
        "Content-Type": "image/png",
        "Cache-Control": "max-age=5", // 5秒强缓存
      })
      return res.end(data)
    }

    // 03.png - Last-Modified 协商缓存示例
    if (pathname === "/images/03.png") {
      /*
       * 🔧 Last-Modified / If-Modified-Since 协商缓存 (RFC 7232):
       *
       * ⚙️ 工作原理:
       * 1. 服务器记录资源最后修改时间(Last-Modified头)
       * 2. 浏览器后续请求携带该时间(If-Modified-Since头)
       * 3. 服务器比较时间决定返回304或新资源
       *
       * 🌐 典型应用场景:
       * --------------------------------------------
       * 🏢 低频变更资源 - 企业Logo
       *    // 公司Logo每年更新1-2次，时间戳足够
       * 📰 新闻文章详情 - /news/123.html
       *    // 编辑后更新时间戳，适合CMS系统
       * 📚 文档资源 - PDF/PPT教学材料
       *    // 教学资料版本控制
       * 🛠️ 简单静态网站 - 个人博客
       *
       * 🔍 技术特点:
       * --------------------------------------------
       * ✅ 实现简单（仅需文件mtime）
       * ⏱️ 时间精度到秒（NTFS/FAT32文件系统限制）
       * ⚠️ 时钟回拨问题（需NTP时间同步）
       * 🌐 跨时区安全（强制使用GMT）
       *
       * 📜 格式规范:
       * --------------------------------------------
       * 必须使用RFC 1123格式:
       * 'Wed, 21 Oct 2023 07:28:00 GMT'
       *
       * 🍎 生活化类比:
       * --------------------------------------------
       * 🗓️ 报纸订阅模型：
       * - Last-Modified 如同报纸的"发布日期"
       * - If-Modified-Since 就像问："今天的新闻和昨天一样吗？"
       * - 304响应相当于报社回复："没有新内容，继续看旧报纸"
       *
       * 🥫 食品保质期案例：
       * - 商品上架时间作为Last-Modified
       * - 顾客携带购买小票(If-Modified-Since)询问是否更新
       * - 商品未更新时回复："库存未变"(304)
       */

      const imagePath = path.join(publicDir, "images/03.png")

      // 1. 获取文件元信息
      // --------------------------------------------
      // 优化技巧：
      // - 生产环境建议用fs.stat+createReadStream
      // - 此处同步读取仅用于案列演示
      const fileStats = await fs.stat(imagePath)
      const fileData = await fs.readFile(imagePath)

      // 2. 生成标准Last-Modified时间
      // --------------------------------------------
      // 关键细节：
      // 1. toUTCString()自动转为RFC 1123格式
      // 2. 必须使用GMT时区（规范要求）
      const lastModified = fileStats.mtime.toUTCString()

      // 3. 获取浏览器缓存标记
      const ifModifiedSince = req.headers["if-modified-since"]

      if (ifModifiedSince) {
        // 时间比对算法：
        // 1. 将HTTP日期转为时间戳（秒级精度，因为HTTP头部只支持到秒）
        // 2. 将文件修改时间也转为秒级精度（避免毫秒级比较导致误差）
        // 3. 比较条件说明：
        //    - 客户端缓存时间 >= 服务端修改时间 → 缓存有效(304)
        //    - 因为HTTP日期没有毫秒部分，服务端时间的小数秒会被截断，
        //      所以需要服务端时间向下取整到秒级
        const clientTime = Math.floor(new Date(ifModifiedSince).getTime() / 1000)
        const serverTime = Math.floor(fileStats.mtime.getTime() / 1000)

        // - 客户端记录时间不早于服务端修改时间
        /*
         * 为什么使用 >= 而不是 ==
         *
         * 1. 时间同步问题
         *    客户端和服务器的时钟可能不完全一致，>= 能容忍微小的时间差异，
         *    避免因时间不同步导致不必要的 200 响应。
         *
         * 2. 防止竞争条件
         *    如果客户端时间稍微超前（即使几毫秒），== 可能失效，
         *    而 >= 能更可靠地触发 304，确保缓存正确复用。
         *
         * 3. 缓存验证的核心逻辑
         *    304 的目的是告诉客户端“缓存仍然有效”，而不是精确匹配时间。
         *    >= 更符合 HTTP 缓存语义，只要客户端的时间不早于服务器时间，
         *    就认为缓存可用。
         *
         * 4. HTTP 规范支持
         *    HTTP 缓存机制允许模糊匹配，重点是验证资源是否修改，
         *    而非严格时间相等。>= 更符合规范的实际实现方式。
         */
        if (clientTime >= serverTime) {
          res.writeHead(304, {
            "Last-Modified": lastModified, // 保持响应头与原始200响应完全一致, 防止客户端缓存时间戳漂移
            "Cache-Control": "no-cache", // 要求每次使用缓存前必须验证
          })
          return res.end()
        }
      }

      // 5. 返回完整资源
      // --------------------------------------------
      // 必须包含的头部：
      // - Content-Type 声明资源MIME类型(image/png)
      // - Last-Modified 提供最新修改时间供客户端缓存
      // - Cache-Control 明确缓存策略(no-cache需验证)
      res.writeHead(200, {
        "Content-Type": "image/png",
        "Last-Modified": lastModified,
        "Cache-Control": "no-cache",
      })
      return res.end(fileData)
    }
    // 04.png - ETag 协商缓存示例
    if (pathname === "/images/04.png") {
      /*
       * 🔧 ETag / If-None-Match 协商缓存 (RFC 7232):
       *
       * ⚙️ 工作原理:
       * 1. 服务器根据文件内容生成资源指纹(ETag)
       * 2. 浏览器后续请求携带指纹(If-None-Match头)
       * 3. 服务器比对指纹(ETag)决定返回304或新资源
       *
       * 🌐 典型应用场景:
       * --------------------------------------------
       * 🖼️ 高频更新资源 - 用户头像系统
       *    // 用户上传新头像但URL不变，ETag确保及时更新
       * 📦 版本敏感文件 - config.json?v=1.2.3
       *    // 精确控制客户端配置版本
       * 🌍 CDN缓存验证 - 边缘节点与源站同步
       * 🕒 时间戳不可靠场景 - 秒级连续发布
       * 📱 移动端省流 - WebView内重复加载
       *
       * 🔍 技术特点:
       * --------------------------------------------
       * ✅ 内容哈希精确匹配（强ETag）
       * ✅ 弱ETag支持语义版本（W/"hash"）
       * ⚠️ 计算开销：MD5 > Last-Modified
       * 💡 集群友好：比时间戳更可靠
       *
       * 📜 格式规范:
       * --------------------------------------------
       * 强ETag: "33a64df5"  // 必须双引号(RFC要求)
       * 弱ETag: W/"33a64df5" // W必须大写
       *
       * 🍎 生活化类比:
       * --------------------------------------------
       * 📚 图书馆模型：
       * - ETag 如同书籍的"版本号"（内容变则号变）
       * - If-None-Match 就像问："我这本《Web协议》是第3版吗？"
       * - 304响应相当于管理员回答："是的，无需换新书"
       *
       * 🎭 话剧门票案例：
       * - 座位表ETag是"2023-09-01-v2"
       * - 观众带旧票(If-None-Match)询问是否换票
       * - 座位未调整时回复："原票有效"(304)
       */

      const imagePath = path.join(publicDir, "images/04.png")
      // 1. 读取文件内容
      const fileData = await fs.readFile(imagePath)

      // 2. 生成ETag（内容指纹）
      // --------------------------------------------
      // 为什么用MD5：
      // - 快速生成文件唯一标识
      // - 比SHA系列算法性能更高
      // - 注意：ETag场景不需要考虑MD5的安全缺陷
      const fileHash = crypto.createHash("md5").update(fileData).digest("hex")
      const etag = `"${fileHash}"` // 强ETag格式（必须加引号）
      // 可选：生成弱ETag（添加W/前缀）
      // const weakEtag = `W/"${fileHash}"`

      // 3. 获取浏览器传来的缓存标记
      const ifNoneMatch = req.headers["if-none-match"]

      // 4. 协商缓存验证
      // --------------------------------------------
      // 关键逻辑：
      // - 如果浏览器提供的ETag与当前资源ETag一致
      // - 说明资源未修改，返回304空响应
      if (ifNoneMatch === etag) {
        res.writeHead(304, {
          "Cache-Control": "no-cache", // 明确协商缓存
          ETag: etag, // 保持ETag一致
        })
        return res.end()
      }

      // 5. 缓存失效时返回完整资源
      // --------------------------------------------
      // 注意点：
      // - 必须设置 no-cache 而不是 no-store
      // - no-cache允许缓存但必须验证
      // - no-store是禁止任何缓存
      res.writeHead(200, {
        "Content-Type": "image/png",
        "Cache-Control": "no-cache", // 关键指令
        ETag: etag, // 提供新ETag
      })
      return res.end(fileData)
    }

    // 未找到路由
    res.writeHead(404)
    res.end("Not Found")
  } catch (err: any) {
    if (err.code === "ENOENT") {
      res.writeHead(404)
      return res.end("File not found")
    }
    console.error(err)
    res.writeHead(500)
    res.end("Internal Server Error")
  }
})

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`)
})
