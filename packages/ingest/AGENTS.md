# Ingest

`@automovie/ingest` deterministically decodes and inspects external media. Callers supply bytes or parsed data. Keep file and URL access with the caller, retargeting in `engine` and mesh recovery in `recovery`. Keep `node:` imports out of `src/`. [Package boundaries](../../.agents/skills/project/SKILL.md#packages).

## Decode formats

Add an `AutoMovieIngest<Format>` owner, private code under `internal/` and result contracts in `interface`. Document supported variants and all refusal conditions in JSDoc.

Decode according to the format grammar. Throw a reason for unsupported or malformed input. Bound untrusted sizes with explicit limits, as in [P6 PPM](src/image/AutoMovieIngestPpmImage.ts). [Inputs](../../.agents/skills/development/convention.md#inputs).

## Verify

Build inputs directly from their format specifications under `test/src/features/ingest/`. Name cases `test_ingest_<case>` and select the affected names. [Validation](../../.agents/skills/development/validation.md).
