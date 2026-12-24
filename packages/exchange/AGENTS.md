# Exchange

`@automovie/exchange` is AutoMovie's portable format boundary. It decodes external media and writes portable files in memory, owning format syntax, byte representation, loss reports and recipient qualification. Shared contracts belong to `@automovie/interface`, mesh recovery to `@automovie/recovery`, and geometry, motion, retargeting, timing and loss evaluation to the [compiler](../../.agents/skills/project/SKILL.md#compiler-ownership). The caller owns file and URL access. Portable delivery covers glTF and GLB files of generated content and an OpenTimelineIO cut.

Keep every conversion as independent of actions and bodies as the [general engine](../../.agents/skills/project/SKILL.md#general-engine). Base it on the format, the request and the supplied data's structure and units.

| Task | Skill |
| --- | --- |
| Decode media observations, interpret source conventions or map audio time | [Ingest](.agents/skills/ingest/SKILL.md) |
| Hold a generation, convert representations or clocks, report loss or qualify a recipient | [Export](.agents/skills/export/SKILL.md) |

## Decoding

Name public decoders `AutoMovieIngest<Format>`. Bound sizes before allocation and state the failed condition when rejecting unsupported or malformed input, as in [P6 PPM](src/image/AutoMovieIngestPpmImage.ts). Build test inputs directly from the format specification.

## Conversion

Name the export namespace `AutoMovieExport`. Keep admission, preparation and writing separate. Keep independent readers and validators in tests. Follow the [delivery guide](docs/export.md) and [input rules](../../.agents/skills/development/implementation.md#inputs).

## Verify

Test both the glTF and GLB containers and resource identity. Run the render package's [`src/internal/export-gltf`](../render/src/internal/export-gltf) suites, which reimport normals, materials, cameras and lights through Three.js. Verify the browser, installed package and native importers in the [E2E jobs](../../.github/workflows/e2e.yml). Record the reader versions, supported features and unverified paths in the [recipient comparison](docs/export.md#compare-recipient-formats).
