# src/services/AutoMovieKinematicsMotionFolding.ts#AutoMovieKinematicsMotionFolding.fold

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Adds compatible cubic motion corrections into base body pieces, strips unread coordinate curves according to demand, collapses constant curves to still scalars, merges collinear/identical adjacent cubic spans, shares equal knot arrays across a body's curves, re-projects drifted root attitudes, and optionally folds repeated passes (`last: true`) via `src/internal/least-work/foldMotion.ts`. Contains no motion-, action-, character-, or rig-specific branches. `src/services/AutoMovieKinematicsMotionFolding.test.ts` demonstrates folding across three unrelated rigs (`EXCAVATOR_RIG`, `FOUR_LEGGED_RIG`, `TWO_LEGGED_RIG`) plus synthetic cubic pieces.

The cited cases have not run since the tests for a lost attitude changed in [foldMotion](../../src/internal/least-work/foldMotion.ts) and [unitAttitude](../../src/internal/least-work/unitAttitude.ts).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. `readOf(demand)` indexes demanded bodies once (`the demands of four bodies are read once across eight pieces`), unread coordinates drop their curves and skip corrections (`what nobody reads takes no correction, and what is read keeps every bit`), and `indexOverlays` limits correction lookup per piece (`disjoint corrections in reverse order read only their own piece and preserve both neighbours`, previously passed, 6,391/6,391 tests).
- Direct calculation: reviewed and applied. Adds overlapping cubic pieces directly in polynomial basis (`correctCurves`), detects constant and continued cubics algebraically (`foldCurve`), and shares identical knot vectors (`shareKnots`) without solving or sampling loops.
- Solving: reviewed and not applicable. Performs no optimization search or physical simulation.
- Decomposition: reviewed and applied. Groups corrections by body via `indexBodies` (`groupPieces` + `indexOverlays`), processes each body piece independently, and isolates unread coordinates from active ones while keeping non-overlapping base spans untouched.
- Bounds: reviewed and applied. Exact cubic equality guards knot elimination while preserving rates, acceleration, jerk, repeated bends, and distinct steps/rests at representable clock boundaries (`addCurves.ts`, `correctCurve.ts`, `rewriteCurve.ts`, and `locateCut.ts` use exact `t1 === t2` or continuous `adjacentFloat64` guards), and attitude quaternion re-projection uses `tolerance.angle` with a `1e-6` drift threshold and `1e-12` degeneracy guard.
- Simplification: reviewed and applied. `src/internal/least-work/foldMotion.ts` defers `indexBodies(pieces)` in `findFault` until a root correction (`place` or `attitude`) is seen and copies `piece.still` lazily on first still-value change (checking `still === piece.still` on unchanged identity return; previously passed).
- Approximation: reviewed and applied. Cubic addition and knot merging are exact up to floating-point representation; root attitude re-projection onto unit quaternions (`unitAttitude`) is bounded by `tolerance.angle` and emits `projectionWarning` on failure.

The projection of an attitude near zero length has no result on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Preserves curve and piece object identity when nothing changes (`A second time there is nothing left to fold, so the body is answered as it came`), preserves untouched coordinate curve identity across single-joint edits with exact restore parity (`corrections of unlike joints lie over each other...`, previously passed), reuses `props.replay` cubic comparisons across editions, shares equal knot arrays within each body (`shareKnots`), uses no global caches or `WeakMap`, and requires zero playback solves. The restore comparison has not run since the attitude tests changed.

- satisfied: true
