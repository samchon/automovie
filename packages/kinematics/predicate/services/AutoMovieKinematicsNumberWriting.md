# src/services/AutoMovieKinematicsNumberWriting.ts#AutoMovieKinematicsNumberWriting.write

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Converts a constant or keyed scalar declaration with resolved key seconds into an exact piecewise cubic `IAutoMovieStagedCurve` over `props.interval` (or `null` if no key occurs) via `src/internal/motion-addition/writeKeys.ts`, `curveOfKeys.ts`, and `curveOfScalarKeys.ts`. Contains no motion-, action-, character-, or rig-specific branches.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns `constantPieces` directly for plain `number` scalars without touching `curveOfScalarKeys`, returns `null` immediately when no finite key occurs, and reads each key once.
- Direct calculation: reviewed and applied. Computes closed-form 1D Fritsch-Carlson monotone cubic Hermite slopes and cubic piece coefficients directly on `Float64Array`s without iterative solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `write`.
- Decomposition: reviewed and applied. Separates scalar key-curve fitting (`curveOfScalarKeys`) from interval clipping/holding (`spanPieces`).
- Bounds: reviewed and not applicable. Exact polynomial construction through every finite key and stated rate, preserving monotonicity on unrated segments and later-key precedence on duplicate seconds.
- Simplification: reviewed and applied. `src/internal/motion-addition/{writeKeys,curveOfKeys,curveOfScalarKeys}.ts` passes `scalar.keys` and `seconds` directly to `curveOfScalarKeys`, eliminating intermediate `{ second, value, rate }` wrapper arrays and `{ x, y, z }` vector objects, preserves subnormal `+-2^-1026` slopes via direct tangent/slope division, and skips `Map` and sorting when finite key seconds strictly increase.
- Approximation: reviewed and not applicable. Exact cubic Hermite interpolation through all finite keys and rates.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `constantPieces`, `curveOfScalarKeys`, and `spanPieces` directly on typed arrays with no global caches or `WeakMap`, producing a directly playable cubic curve before playback requiring zero playback solves; nothing outlives a call.

- satisfied: true
