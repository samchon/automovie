# src/services/AutoMovieKinematicsNumberWriting.ts#AutoMovieKinematicsNumberWriting.write

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`write` delegates to `writeKeys` (`src/internal/motion-addition/writeKeys.ts`), which writes a constant or keyed scalar exactly through `constantPieces`, `curveOfScalarKeys` and `spanPieces`. It is a rig-independent scalar curve utility with no mass, gravity, equilibrium or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only the supplied scalar/keys and interval are processed; commas/duplicate seconds are resolved in key order and non-arriving keys count nothing, with no excluded work.
- Direct calculation: `curveOfScalarKeys` computes the keyed cubic directly and `spanPieces`/`constantPieces` clip it to the requested interval exactly.
- Solving: No coordinate/target solve exists; rates between keys are derived directly from key values and explicit rates without iteration.
- Decomposition: Keys are handled per interval span, with duplicate seconds resolved by key order and constant values by one piece.
- Bounds: A key with `Infinity` second is omitted; the first/last values hold outside keys; exact endpoint values are preserved by construction.
- Simplification: `constantPieces` emits one constant piece instead of repeated zero coefficients, and `spanPieces` reuses the keyed cubic pieces.
- Approximation: The written curve is exact through keys; key values and rates use cubic Hermite interpolation with no extra fitting tolerance or sampling.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`write` computes from its inputs only and keeps no state; callers needing the scalar representation across spans reuse the returned staged curve rather than rewriting it. It does not retain caches or global data.

- satisfied: true
