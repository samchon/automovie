# src/services/AutoMovieKinematicsMomentTimes.ts#AutoMovieKinematicsMomentTimes.order

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Pre-solve partial temporal ordering of listed moments using stated seconds and exact-equality duration bounds via `src/internal/moment-times/orderTied.ts`. Contains no motion-, action-, character-, or rig-specific branches. Operates solely on moment indices, stated seconds, and duration bounds (`least === most`) without running any constraint solve. `src/services/AutoMovieKinematicsMomentTimesOrder.test.ts` (`orders tied moments by exact offset across time scales and preserves list order for untied or simultaneous moments`) verifies exact chains, untied moments, simultaneous ties, `listed.length < 2` zero-read short-circuit, and edit/restore parity across three time scales (`1e-3`, `1`, `1e3`; previously passed; the earlier Kinematics suite passed 6,391/6,391).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns immediately for `listed.length < 2` without reading `moments` or `durations` (verified with `Proxy` read count `reads === 0` for `[]` and `[4]` in `AutoMovieKinematicsMomentTimesOrder.test.ts`, previously passed).
- Direct calculation: reviewed and applied. Computes exact relative offsets along rooted union-find trees directly from `second` and `least === most` edges without invoking the moment-time solver.
- Solving: reviewed and not applicable. Performs no optimization, search, or simulation; inconsistent exact cycles are deferred to `AutoMovieKinematicsMomentTimes.solve`.
- Decomposition: reviewed and applied. Groups listed positions by connected component root so only mutually tied moments are sorted against each other while untied moments keep their list positions.
- Bounds: reviewed and not applicable. Exact algebraic offsets require no pruning or stopping bounds.
- Simplification: reviewed and applied. `src/internal/moment-times/orderTied.ts` caches complete paths in `placesByMoment[moment] ??= trace(moment)` after the union-find tree is finalized (preserving exact floating-point sum order and rounded ties rather than mutating intermediate paths during union) and skips copying/sorting singleton groups (`if (places.length === 1) continue;`).
- Approximation: reviewed and not applicable. Exact floating-point offset arithmetic with no interpolation or fitting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

No global cache or `WeakMap` is used. The sole multi-track caller in the workspace (`src/internal/path-timing/boundTracks.ts`) already calls `orderTied.prepare(moments, durations)` directly to reuse one union-find table across tracks, while public `AutoMovieKinematicsMomentTimes.order` has no multi-list workspace caller. `src/services/AutoMovieKinematicsMomentTimesOrder.test.ts` verifies zero-read short-circuit on `listed.length < 2` and edit/restore parity against fresh calls (previously passed).

- satisfied: true

# src/services/AutoMovieKinematicsMomentTimes.ts#AutoMovieKinematicsMomentTimes.solve

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

General temporal constraint and preference scheduler solving moment timestamps from difference bounds, lexicographic proportional preference objectives, share moments, curve-driven preferred durations, causal events, call-off cuts, and immutable past plans via `src/internal/moment-times/solveMoments.ts`. Contains no motion-, action-, character-, or rig-specific branches. Every solve is driven strictly by the caller's moments, durations, events, wanted poses, cuts, readers, and past state; `src/services/AutoMovieKinematicsMomentTimes.test.ts` exercises unrelated multi-mechanism timing graphs (`three machines of one table of rows`: reach-grip, four-foot walk rhythm, multi-joint arm) alongside cuts, events, shares, shifts, curves, no-op cut isolation, and 200 random networks against a reference solver. The Compiler registers it in [registerPasses](../../../compiler/src/internal/staging-compilation/registerPasses.ts), and [setTimes](../../src/internal/schedule-setting/setTimes.ts) asks it for every leg.

A moment that never comes is infinite, and that is now compared by its order in [callOff](../../src/internal/moment-times/callOff.ts), [earliestMoments](../../src/internal/moment-times/earliestMoments.ts), [endsAny](../../src/internal/moment-times/endsAny.ts), [passBegin](../../src/internal/moment-times/passBegin.ts), [relaxAcyclicMoments](../../src/internal/moment-times/relaxAcyclicMoments.ts) and [solveShares](../../src/internal/moment-times/solveShares.ts). The cases have not run since then.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Skips re-solving on no-op cuts (`isNoOpCut`) and freezes unaffected open connected components in `solveNext` so only components dirty from an event or cut are re-solved (`a clock from ... keeps %i distinct ties and their end` bounds duration `least` reads for 16 and 32 tied moments, and `no-op cuts and unaffected components avoid re-solving and match fresh calls across edits and restore` expects `withNoOpCut.reads === baseline.reads` on disconnected component B).
- Direct calculation: reviewed and applied. Fixes stated seconds, passed moments (`past`), and unreachable moments (`Infinity` for events that never occur) directly before difference-constraint solving.
- Solving: reviewed and applied. Solves the remaining unknown moment seconds via difference-constraint feasibility, lexicographic proportional miss minimization, and fixed-point curve iteration (`solveCurves` -> `relaxCurves`), with no time-stepping simulation.
- Decomposition: reviewed and applied. Splits causal evolution chronologically at events and cuts, preserving all seconds at or before each trigger and decomposing `solveNext` into connected components of open moments so unaffected subgraphs stay frozen.
- Bounds: reviewed and applied. Uses `props.tolerance` to admit rounding-level rings, detect insufficient floating-point precision (`range` finding), and stop iterative curve/share refinement with `undecided` diagnostics when convergence fails.
- Simplification: reviewed and applied. `src/internal/moment-times/solveMoments.ts` `solveNext` allocates `adj` lists lazily only for linked open moments (`(adj[a] ??= []).push(b)`) instead of pre-allocating `count` empty arrays on every step.
- Approximation: reviewed and applied. Curve-based preferences are evaluated via fixed-point iteration (`relaxCurves`) against exact cubic curve evaluations, reporting `undecided` with the observed miss whenever a curve or cross-pass share cannot be proved within tolerance. The controls are `a curve whose value jumps over every answer is named with its miss`, `a need across two passes lengthens both in proportion, and an unproved one is undecided` and [the cases of relaxCurves](../../src/internal/moment-times/relaxCurves.test.ts).

Unreached events, open bounds and call-offs at the tolerance have not run against the reference solver on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `ground` (`prepareGround`), `curves`, and prior component seconds across chronological event/cut transitions inside one `solve` call without global caches or `WeakMap`, supports incremental continuation from `props.past` while preserving passed timestamps bit-for-bit (`what has passed stands to the last bit, and the rest is planned as if it were one call`, `replaying two past calls cannot replace the first end with the second`), and is memoized per pass in `packages/compiler/src/internal/staging-compilation/registerPasses.ts` via `keep("times", ...)`. `no-op cuts and unaffected components avoid re-solving and match fresh calls across edits and restore` compares component reads on no-op cuts and edits with their restore. These comparisons have not run since the call-offs and passes compare infinite moments by their order.

- satisfied: true
