# Exchange

`@automovie/exchange` decodes external media and writes portable files in memory. It owns format syntax, byte representation and conversion reports. Shared contracts belong to `interface`, mesh recovery to `recovery`, and geometry, motion, retargeting, timing and loss evaluation to the [compiler](../../.agents/skills/project/SKILL.md#compiler-ownership). The caller owns file and URL access.

## Decoding

Follow [ingest](.agents/skills/ingest/SKILL.md) when interpreting source coordinates, adopting external motion, mapping audio time or preparing audio cues.

Keep public decoders under `AutoMovieIngest<Format>`. Read bytes or parsed documents deterministically. Bound sizes before allocation and give a clear reason for rejecting unsupported or malformed input, as in [P6 PPM](src/image/AutoMovieIngestPpmImage.ts). Build test inputs directly from the format specification.

## Conversion

Follow [export](.agents/skills/export/SKILL.md) when holding a source, changing a representation or clock, or qualifying a recipient.

Expose `AutoMovieExport` from the package root. Keep the implementation usable in browsers and Node. Use public compiler readers for prepared values and pass decoded observations to the compiler for comparison. Keep independent readers and validators in tests.

Keep admission, preparation and writing separate. [Delivery guide](docs/export.md) · [Numeric domains](../../.agents/skills/development/convention.md#inputs)

## Verify

Run affected tests with `pnpm --filter @automovie/exchange test <path>`. Check both containers, independent reimport, resource identity, loss budgets and cleanup. Render owns the [Three.js reimport tests](../render/src/internal/export-gltf) for normals, materials, cameras and lights. Run them with `pnpm --filter @automovie/render test src/internal/export-gltf`. Verify the browser, installed package and native importers in the [E2E jobs](../../.agents/skills/development/testing/running.md#ci). Record the reader versions, supported features and any unverified paths.
