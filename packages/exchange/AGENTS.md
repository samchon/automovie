# Exchange

`@automovie/exchange` decodes external media and writes portable files in memory: glTF and GLB of generated content, and an OpenTimelineIO cut. Mesh recovery belongs to `@automovie/recovery`, and geometry, motion, retargeting and timing to the compiler. The caller owns file and URL access.

| Task | Skill |
| --- | --- |
| Decode media, interpret source conventions or map audio time | [Ingest](.agents/skills/ingest/SKILL.md) |
| Convert representations or clocks, report loss or qualify a recipient | [Export](.agents/skills/export/SKILL.md) |

- Decide a conversion from the format, the request and the data's structure and units, never from the action or body it carries.
- When the compiler lacks a calculation, add it there in general form or report it to its owner. Never make it here.
- Import no `node:` module or `three` in shipped source.
- Test both glTF and GLB, and run the render package's [`src/internal/export-gltf`](../render/src/internal/export-gltf) suites, which reimport the result through Three.js.
