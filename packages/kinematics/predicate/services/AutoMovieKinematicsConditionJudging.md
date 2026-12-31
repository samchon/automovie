# src/services/AutoMovieKinematicsConditionJudging.ts#AutoMovieKinematicsConditionJudging.judge

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Evaluates a staging condition or event predicate over an interval of a compiled motion, returning truth windows and optionally stopping at the first certain true instant (`src/internal/condition-judging/judgeCondition.ts`). General across any predicate tree (`within`, `all`, `any`, etc.) and measure type without motion-, action-, character-, or rig-specific branches. Delegates measure resolution to `resolveMeasures`, motion context creation to `createContext`, and predicate evaluation to `judgePredicate`; runs zero pose solves or simulations.

A predicate over a coordinate or a moved body reads the held end behind a curve, as playback shows it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns immediately with an `untested` window and `reference` error when the statement has no predicate before creating `IMeasureContext`, passes `first` through to `judgePredicate` so first-moment queries stop early (`firstOnly.windows.length < initial.windows.length`), and invokes `readMoment` only when `interval.start === interval.end && side === "left"`.
- Direct calculation: reviewed and applied. Clips the query interval directly against `motion.interval` (`clipInterval`) and resolves statement measures once via `resolveMeasures`.
- Solving: reviewed and applied. Only performs 1D time-root refinement to `tolerance.time` between false and true readings inside `judgePredicate`; performs no pose solving or simulation.
- Decomposition: reviewed and applied. Evaluates compound predicates (`all`, `any`) by combining independent leaf measure windows so a decided branch can resolve the whole even when another leaf is `untested`.
- Bounds: reviewed and applied. Clips out-of-range intervals with a `range` finding, ensures `first` is reported no later than the crossing within time tolerance, and emits an `undecided` finding when an open window precedes `first`.
- Simplification: reviewed and applied. Thin orchestration wrapper delegating directly to `judgePredicate` and `prepareConditionJudge` without duplicating measure evaluation.
- Approximation: reviewed and not applicable. Performs zero curve fitting or surrogate interpolation; uses exact analytic polynomial bounds where available and explicitly tags sampled measures (`by: "samples"`) with `tolerance.time` bisection and `undecided` open-prefix reporting per `AutoMovieKinematicsConditionJudging.judge`.

Rounding two nearby endpoints to the same scalar can hide a gap outside the requested tolerance. `sourceSolids` now reduces both Physics endpoints independently, including the maximum over enclosing links. `sampleMeasure` retains signed offsets. `compareSpan` subtracts the bound with its rounding term before applying each endpoint correction. `judgeSource` leaves an unresolved overlap undecided. This uses the original pose reading for each sample and adds no geometry queries.

It found a separate loss of precision in the pose rows. The pose rows now retain both signs and choose the nearer pair in either declaration order. The joint review of the pose changes is pending.

A second pair whose exact distance was strictly smaller also lost its derivative when the two residual bounds touched. `sourceSolids` now marks even representable gaps for directed subtraction, sharing zero corrections. When subtraction alone obscures the tolerance decision, `compareSpan` compares the four terms on a common binary grid. The pose rows subtract each finite bound outward. For overlapping residuals `nearerGap` compares the original projections preserved by Physics before choosing a derivative. [compareSpan](../../src/internal/motion-measuring/compareSpan.ts) still compares the four terms on a common grid wherever subtraction leaves the decision open. The joint review is still to come.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reads one already-compiled `motion` without mutating it or running pose solves, and stores no global cache or `WeakMap`. A call without a shared context keeps nothing, so an edited motion cannot meet an old reading.

- satisfied: true
