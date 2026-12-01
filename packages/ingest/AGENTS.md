# Ingest

`@automovie/ingest` deterministically decodes and inspects external media from bytes or parsed data. File and URL access belong to the caller, retargeting to `engine` and mesh recovery to `recovery`. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

## Formats

Keep `node:` imports out of `src/`. Add each format as an `AutoMovieIngest<Format>` owner, with private code under `internal/` and result contracts in `interface`. Throw a reason for unsupported or malformed input, and bound untrusted sizes with explicit limits, as in [P6 PPM](src/image/AutoMovieIngestPpmImage.ts). [Inputs](../../.agents/skills/development/convention.md#inputs)

## Verify

Build test inputs directly from the format specification under `test/src/features/ingest/`, in cases named `test_ingest_<case>`. [Validation](../../.agents/skills/development/validation.md)
