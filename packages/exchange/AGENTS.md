# Exchange

`@automovie/exchange` is AutoMovie's portable format boundary. It decodes external media and writes portable files in memory, owning format syntax, byte representation, loss reports and recipient qualification. Mesh recovery belongs to `@automovie/recovery`, and geometry, motion, retargeting, timing and loss evaluation to the compiler. The caller owns file and URL access. Portable delivery covers glTF and GLB files of generated content and an OpenTimelineIO cut.

Decide every conversion from the format, the request and the supplied data's structure and units, never from the action or body it carries. When the compiler lacks a calculation, add it there in general form or report it to its owner. Never make it here. Import no `node:` module or `three` in shipped source.

| Task | Skill |
| --- | --- |
| Decode media, interpret source conventions or map audio time | [Ingest](.agents/skills/ingest/SKILL.md) |
| Convert representations or clocks, report loss or qualify a recipient | [Export](.agents/skills/export/SKILL.md) |

## Verify

Test both the glTF and GLB containers. Run the render package's [`src/internal/export-gltf`](../render/src/internal/export-gltf) suites, which reimport the result through Three.js. Record the reader versions, supported features and unverified paths in the [recipient comparison](docs/export.md#compare-recipient-formats).
