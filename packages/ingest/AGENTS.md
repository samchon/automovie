# Ingest package

`@automovie/ingest` owns deterministic decoding and inspection of external media bytes: glTF, GLB and VRM models and motion takes, WAVE audio, P6 PPM images, TrueType fonts and parsed documents with humanoid skeleton mapping. See the [package boundaries](../../.agents/skills/project/SKILL.md#packages).

## Boundaries

| Not here | Owner |
| --- | --- |
| Reading files or fetching URLs | The caller, such as `cli` or a production |
| Decoded data contracts | `interface` |
| Retargeting an adopted motion | `engine` |
| Rebuilding a mesh as curves | `recovery` |

## Adding a format

Add an `AutoMovieIngest<Format>` owner in `src/<format>/` with private code under `internal/`, and declare its result types in `interface`. Its JSDoc lists the supported variants and every `@throws` condition, because callers rely on them.

## Invariants

- Every entry takes bytes or parsed data; nothing under `src/` imports `node:`.
- Decode by the format's grammar alone; never test decoded numbers for `NaN`.
- Unsupported or malformed input throws with its reason; never guess a value.
- Bound untrusted sizes by explicit limits, as `AutoMovieIngestPpmImage` does.

[Inputs](../../.agents/skills/development/convention.md#inputs) owns the decoding rule.

## Checks

Tests live in `test/src/features/ingest/` and are named `test_ingest_<case>`; select them by substring under [validation](../../.agents/skills/development/validation.md). They build their input bytes in the test from the format's specification; keep it that way rather than checking in assets.
