# Exchange

`@automovie/exchange` is AutoMovie's portable format boundary. It decodes external media and writes portable files in memory, owning format syntax, byte representation, loss reports and recipient qualification. Shared contracts belong to `@automovie/interface`, mesh recovery to `@automovie/recovery`, and geometry, motion, retargeting, timing and loss evaluation to the [compiler](../../.agents/skills/project/SKILL.md#compiler-ownership). The caller owns file and URL access.

| Task | Skill |
| --- | --- |
| Decode media observations, interpret source conventions or prepare audio cues | [Ingest](.agents/skills/ingest/SKILL.md) |
| Hold a generation, convert representations or clocks, report loss or qualify a recipient | [Export](.agents/skills/export/SKILL.md) |

## Decoding

Keep public decoders under `AutoMovieIngest<Format>`. Read bytes or parsed documents deterministically. Bound sizes before allocation and give a clear reason for rejecting unsupported or malformed input, as in [P6 PPM](src/image/AutoMovieIngestPpmImage.ts). Build test inputs directly from the format specification.

## Conversion

Expose `AutoMovieExport` from the package root. Keep the implementation usable in browsers and Node. Use public compiler readers for prepared values and pass decoded observations to the compiler for comparison. Keep independent readers and validators in tests.

Keep admission, preparation and writing separate. [Delivery guide](docs/export.md) · [Numeric domains](../../.agents/skills/development/convention.md#inputs)

## Verify

Run affected tests under the [local run rules](../../.agents/skills/development/testing/running.md#local-runs). Check both containers, independent reimport, resource identity, loss budgets and cleanup. Render owns the [Three.js reimport tests](../render/src/internal/export-gltf) for normals, materials, cameras and lights. Run them as the render package's `src/internal/export-gltf` suites. Verify the browser, installed package and native importers in the [E2E jobs](../../.agents/skills/development/testing/running.md#ci). Record the reader versions, supported features and any unverified paths.
