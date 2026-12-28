# Exchange

`@automovie/exchange` decodes external media and reports conversion losses. It writes generated assets as glTF or GLB and edits as OpenTimelineIO cuts, all in memory. The caller owns file and URL access.

Take geometry, motion and fitted clips from the compiler SDK. `@automovie/film` decides delivery spans, resampling, timing and admission. Mesh recovery belongs to `@automovie/recovery`.

| Task | Skill |
| --- | --- |
| Write or change a public function, or its evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Decode media, interpret source conventions or map audio time | [Ingest](.agents/skills/ingest/SKILL.md) |
| Convert representations or clocks, report loss or qualify a recipient | [Export](.agents/skills/export/SKILL.md) |

Decide a conversion from the format, the request and the data's structure and units, never from the action, instrument or body it carries.

- Never patch the content of one file or clip that comes out wrong. Correct how the format, or the convention of the tool that wrote it, is read for every such file. Otherwise report the fault in the file.
- When the compiler lacks a calculation, such as resampling a motion, apportioning tolerance through a skeleton, performing a score or fitting a skin to another rig, add it there in general form or report it to its owner. Never make it here.
- Never import or dynamically load a `node:` module or `three` in shipped source.
- Bind nodes to target joints only through the [caller's mapping](.agents/skills/contracts/clauses.md#format-decides). Never infer a binding from a name.
- Test both glTF and GLB, and run the render package's [`src/internal/export-gltf`](../render/src/internal/export-gltf) suites, which reimport the result through Three.js.
