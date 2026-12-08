# Ingest

`@automovie/ingest` deterministically decodes and inspects external media from bytes or parsed data. File and URL access belong to the caller, retargeting to `engine` and mesh recovery to `recovery`. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

## Formats

Add each format as an `AutoMovieIngest<Format>` owner with private decoders under `src/internal/` and result contracts in `interface`. Throw a clear reason for unsupported or malformed bytes, and bound untrusted sizes with explicit limits, as in [P6 PPM](src/image/AutoMovieIngestPpmImage.ts). [Inputs](../../.agents/skills/development/convention.md#inputs)

## Verify

Build test inputs directly from the format specification, and run affected unit suites with `pnpm test <path>` from this package or `pnpm --filter @automovie/ingest test <path>` from the root. [Testing](../../.agents/skills/development/testing/SKILL.md)
