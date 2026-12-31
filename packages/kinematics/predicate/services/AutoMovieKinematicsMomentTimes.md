# src/services/AutoMovieKinematicsMomentTimes.ts#AutoMovieKinematicsMomentTimes.order

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Pre-solve partial temporal ordering of listed moments using stated seconds and exact-equality duration bounds via `src/internal/moment-times/orderTied.ts`. Contains no motion-, action-, character-, or rig-specific branches. Operates solely on moment indices, stated seconds, and duration bounds (`least === most`) without running any constraint solve.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns immediately for `listed.length < 2` without reading `moments` or `durations`.
- Direct calculation: reviewed and applied. Computes exact relative offsets along rooted union-find trees directly from `second` and `least === most` edges without invoking the moment-time solver.
- Solving: reviewed and not applicable. Performs no optimization, search, or simulation; inconsistent exact cycles are deferred to `AutoMovieKinematicsMomentTimes.solve`.
- Decomposition: reviewed and applied. Groups listed positions by connected component root so only mutually tied moments are sorted against each other while untied moments keep their list positions.
- Bounds: reviewed and not applicable. Exact algebraic offsets require no pruning or stopping bounds.
- Simplification: reviewed and applied. `src/internal/moment-times/orderTied.ts` caches complete paths in `placesByMoment[moment] ??= trace(moment)` after the union-find tree is finalized (preserving exact floating-point sum order and rounded ties rather than mutating intermediate paths during union) and skips copying/sorting singleton groups (`if (places.length === 1) continue;`).
- Approximation: reviewed and not applicable. Exact floating-point offset arithmetic with no interpolation or fitting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

No global cache or `WeakMap` is used. The sole multi-track caller in the workspace (`src/internal/path-timing/boundTracks.ts`) already calls `orderTied.prepare(moments, durations)` directly to reuse one union-find table across tracks, while public `AutoMovieKinematicsMomentTimes.order` has no multi-list workspace caller.

- satisfied: true

# src/services/AutoMovieKinematicsMomentTimes.ts#AutoMovieKinematicsMomentTimes.solve

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

General temporal constraint and preference scheduler solving moment timestamps from difference bounds, lexicographic proportional preference objectives, share moments, curve-driven preferred durations, causal events, call-off cuts, and immutable past plans via `src/internal/moment-times/solveMoments.ts`. Contains no motion-, action-, character-, or rig-specific branches. The Compiler registers it in [registerPasses](../../../compiler/src/internal/staging-compilation/registerPasses.ts), and [setTimes](../../src/internal/schedule-setting/setTimes.ts) asks it for every leg.

A moment that never comes is infinite, and that is now compared by its order in [callOff](../../src/internal/moment-times/callOff.ts), [earliestMoments](../../src/internal/moment-times/earliestMoments.ts), [endsAny](../../src/internal/moment-times/endsAny.ts), [passBegin](../../src/internal/moment-times/passBegin.ts), [relaxAcyclicMoments](../../src/internal/moment-times/relaxAcyclicMoments.ts) and [solveShares](../../src/internal/moment-times/solveShares.ts).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Skips re-solving on no-op cuts (`isNoOpCut`) and freezes unaffected open connected components in `solveNext` so only components dirty from an event or cut are re-solved.
- Direct calculation: reviewed and applied. Fix stated seconds, previously reached moments and unreachable events before solving the remaining difference constraints.
- Solving: reviewed and applied. Solves the remaining unknown moment seconds via difference-constraint feasibility, lexicographic proportional miss minimization, and fixed-point curve iteration (`solveCurves` -> `relaxCurves`), with no time-stepping simulation.
- Decomposition: reviewed and applied. Splits causal evolution chronologically at events and cuts, preserving all seconds at or before each trigger and decomposing `solveNext` into connected components of open moments so unaffected subgraphs stay frozen.
- Bounds: reviewed and applied. Uses `props.tolerance` to admit rounding-level rings, detect insufficient floating-point precision (`range` finding), and stop iterative curve/share refinement with `undecided` diagnostics when convergence fails.
- Simplification: reviewed and applied. `src/internal/moment-times/solveMoments.ts` `solveNext` allocates `adj` lists lazily only for linked open moments (`(adj[a] ??= []).push(b)`) instead of pre-allocating `count` empty arrays on every step.
- Approximation: reviewed and applied. Curve-based preferences are evaluated via fixed-point iteration (`relaxCurves`) against exact cubic curve evaluations, reporting `undecided` with the observed miss whenever a curve or cross-pass share cannot be proved within tolerance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`solveNext` carries completed seconds through the cut and revisits the connected components of open moments. Components unaffected by the event retain their times. The schedule supplies playback directly.

- satisfied: true
