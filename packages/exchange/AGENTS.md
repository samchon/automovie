# Exchange

`@automovie/exchange` reads external media and writes portable files in memory. Shared contracts belong to `interface`, geometry, motion and retargeting to `core`, and mesh recovery to `recovery`. The caller owns file and URL access. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

## Decoding

Follow [ingest](.agents/skills/ingest/SKILL.md) when interpreting source coordinates, adopting external motion or preparing timed audio features.

Keep public decoders under `AutoMovieIngest<Format>`. Read bytes or parsed documents deterministically. Bound sizes before allocation and give a clear reason for rejecting unsupported or malformed input, as in [P6 PPM](src/image/AutoMovieIngestPpmImage.ts). Build test inputs directly from the format specification.

## Conversion

Expose `AutoMovieExport` from the package root. Keep the implementation usable in browsers and Node. Use the public roots of `@automovie/core` and `@automovie/interface`. Keep independent readers and validators in tests.

Pin the generation before loading resources. Transfer ownership once and release it on completion, refusal or disposal. Keep admission, preparation and writing separate. Validate each target representation, measure conversion error in the requested units and report unsupported features. Return a complete file set or a located refusal. [Delivery guide](docs/export.md) · [Numeric domains](../../.agents/skills/development/convention.md#inputs)

## Verify

Run affected tests with `pnpm --filter @automovie/exchange test <path>`. Check both containers, independent reimport, resource identity, loss budgets and cleanup. Render owns the [Three.js reimport tests](../render/src/internal/export-gltf) for normals, materials, cameras and lights. Run them with `pnpm --filter @automovie/render test src/internal/export-gltf`. Verify the browser, installed package and native importers in the [E2E jobs](../../.agents/skills/development/testing/running.md#ci). Record the reader versions, supported features and any unverified paths.
