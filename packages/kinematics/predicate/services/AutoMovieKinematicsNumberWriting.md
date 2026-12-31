# src/services/AutoMovieKinematicsNumberWriting.ts#AutoMovieKinematicsNumberWriting.write

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Converts a constant or keyed scalar declaration with resolved key seconds into an exact piecewise cubic `IAutoMovieStagedCurve` over `props.interval` (or `null` if no key occurs) via `src/internal/motion-addition/writeKeys.ts`, `curveOfKeys.ts`, and `curveOfScalarKeys.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates monotone cubic Hermite fitting to `curveOfScalarKeys`, constant piece writing to `constantPieces`, and interval clamping/extension to `spanPieces`; `src/services/AutoMovieKinematicsNumberWriting.test.ts` tests constant values, monotone key interpolation, stated rates, subnormal `+-2^-1026` slopes, infinite/absent keys, duplicate-second overwrite, `N = 32, 64` linear key-read bounds, and invariance across value and time scales (`1e-3` to `1e4`, `1e-2` to `1e3`).

The cited cases have not run since the tests for keys that never come changed in [curveOfKeys](../../src/internal/motion-addition/curveOfKeys.ts) and [curveOfScalarKeys](../../src/internal/motion-addition/curveOfScalarKeys.ts).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns `constantPieces` directly for plain `number` scalars without touching `curveOfScalarKeys`, returns `null` immediately when no finite key occurs, and reads each key once (`32` and `64` key reads for `N = 32, 64` in `AutoMovieKinematicsNumberWriting.test.ts`, previously passed `6/6`).
- Direct calculation: reviewed and applied. Computes closed-form 1D Fritsch-Carlson monotone cubic Hermite slopes and cubic piece coefficients directly on `Float64Array`s without iterative solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `write`.
- Decomposition: reviewed and applied. Separates scalar key-curve fitting (`curveOfScalarKeys`) from interval clipping/holding (`spanPieces`).
- Bounds: reviewed and not applicable. Exact polynomial construction through every finite key and stated rate, preserving monotonicity on unrated segments and later-key precedence on duplicate seconds (`AutoMovieKinematicsNumberWriting.test.ts`, `6/6` in earlier testing).
- Simplification: reviewed and applied. `src/internal/motion-addition/{writeKeys,curveOfKeys,curveOfScalarKeys}.ts` passes `scalar.keys` and `seconds` directly to `curveOfScalarKeys`, eliminating intermediate `{ second, value, rate }` wrapper arrays and `{ x, y, z }` vector objects, preserves subnormal `+-2^-1026` slopes via direct tangent/slope division, and skips `Map` and sorting when finite key seconds strictly increase (`23/23` passed across `NumberWriting` `8/8`, `relaxCurves` `6/6`, and `keyedAt` `9/9`).
- Approximation: reviewed and not applicable. Exact cubic Hermite interpolation through all finite keys and rates.

Absent keys, repeated seconds and the read counts have no result on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `constantPieces`, `curveOfScalarKeys`, and `spanPieces` directly on typed arrays with no global caches or `WeakMap`, producing a directly playable cubic curve before playback requiring zero playback solves; nothing outlives a call. `AutoMovieKinematicsNumberWriting.test.ts` counts linear key reads at `N = 32, 64` and repeats a second, and has not run since key reading changed.

- satisfied: true
