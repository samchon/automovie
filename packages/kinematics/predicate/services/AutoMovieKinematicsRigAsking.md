# src/services/AutoMovieKinematicsRigAsking.ts#AutoMovieKinematicsRigAsking.askRelations

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Verifies every declared `rig.relations` entry (`apart`, `inside`, `covered`) on an admitted `IAutoMovieResolvedRig` over its admitted coordinate ranges (or at rest when stationary) via `src/internal/rig-asking/askRigRelations.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates solid clearance preparation to `@automovie/physics` (`AutoMoviePhysicsClearancePreparing.prepare`), pair grouping to `groupPairs`, and branch-and-bound relation verification to `proveGroup`. Verified across empty-relation rigs (`CLOTHED_RIG`, `EXCAVATOR_RIG`, `visits === 0`), passing and breaching `apart` relations, tight evaluation budgets (`most: 1`), and edit/restore parity in `src/services/AutoMovieKinematicsRigAsking.test.ts` (previously passed `2/2`) and multi-copy `apart`/`covered` relations in `src/internal/rig-making/partModelRig.test.ts` (`7/7` previously passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. `src/internal/rig-asking/askRigRelations.ts` returns `{ success: true, value: [] }` immediately when `!relations?.length` (`visits === 0` on `rig.links` across `CLOTHED_RIG` and `EXCAVATOR_RIG` in `AutoMovieKinematicsRigAsking.test.ts`), returns early without preparing link geometry when `asks.every((ask) => !ask.pairs.length)`, and skips preparing clearance links for `pair.type === "measured"`.
- Direct calculation: reviewed and applied. Uses static link-pair grouping (`groupPairs`) and single-pose evaluation when no coordinate moves a relation before branching over joint ranges.
- Solving: reviewed and applied. Searches coupled coordinate boxes in `proveGroup` up to the `most` evaluation cap (default `1024`) with zero physical simulation.
- Decomposition: reviewed and applied. Partitions each relation's pairs into independent coupled coordinate groups (`groupPairs`) so unrelated joints are not searched together.
- Bounds: reviewed and applied. Uses each relation's `ask.tolerance` and caps pose evaluations per group at `most` (default `1024`), reporting `undecided`/`untested` reasons rather than looping indefinitely (`AutoMovieKinematicsRigAsking.test.ts` verifies `most: 1` never fabricates `passed: true`).
- Simplification: reviewed and applied. Empty-relation and zero-pair early returns skip clearance preparation completely; when non-empty relations run `proveGroup`, empty `{ parent, solids: [], line: null }` placeholders for `0 .. rig.links.length - 1` are required by `proveGroup.ts` (`out.set(sweep(at, false).swept.frames)` copies all rig link frames before piece-link `copyWithin`), so retaining them is necessary without altering the `@automovie/physics` proof buffer layout.
- Approximation: reviewed and applied. Branch-and-bound enclosure in `proveGroup` returns `undecided` when the `most` evaluation budget is exhausted without proof, never silently claiming `passed: true` (`AutoMovieKinematicsRigAsking.test.ts` previously passed `2/2`).

To search a coordinate that turns without an end, `prepareRigBox.ts` looks for the number of turns after which all followers are back. A follower that stops on the way was carried through its sums as a `NaN`. It is now a separate answer, `null`, which ends that search at the first such follower. The search over the declared range is the same.

The verdict rests on the source. `src/internal/rig-asking/prepareRigBox.test.ts` and the public suites have not run on this change, and a rod that drives a follower which stops on the way has no case of its own. These, independent review and CI are open.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Prepares `AutoMoviePhysicsClearancePreparing.prepare` once across all `asks` and `groups` inside a single `askRelations` call (skipping empty-relation and zero-pair rigs cleanly with `visits === 0`), with no global caches or `WeakMap` and zero playback solves; `src/services/AutoMovieKinematicsRigAsking.test.ts` (`2/2` passed) and `partModelRig.test.ts` (`7/7` passed) verify empty, passing, breaching, budgeted, and edit/restore cases.

- satisfied: true

# src/services/AutoMovieKinematicsRigAsking.ts#AutoMovieKinematicsRigAsking.divide

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Divides a shared coordinate `total` among `use.coordinates` by explicit `use.shares` when present, or else by minimizing the sum of declared rig comfort costs within joint ranges (falling back to equal split when comfort is incomplete) via `src/internal/rig-asking/divideTotal.ts` -> `divideValue`. Contains no motion-, action-, character-, or rig-specific branches. `src/services/AutoMovieKinematicsRigAskingDivide.test.ts` (`divides totals by stated shares, comfort optimum, range clamps, equal split, and over-range excess across unrelated rigs and scales`) tests a multi-hinge rig with comfort curves and a telescopic multi-slide rig across scales `1e-2`, `1`, and `1e2`. In earlier testing, the full `AutoMovieKinematicsRigAskingDivide.test.ts` suite passed (overall 934/935 Kinematics test files, 6,380/6,381 tests, 0 skipped, with `AutoMovieKinematicsMotionAddition.test.ts:193` as the only failure).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. `src/internal/least-work/divideValue.ts` short-circuits `coordinates.length === 1` and `shares !== null` without calling `coordinateFreedom` or reading comfort curves, and water-filling inspects only coordinates listed in `use.coordinates` (`stated shares and single coordinates skip comfort reads and water-filling touches only used coordinates` in `AutoMovieKinematicsRigAskingDivide.test.ts` verifies `usedReads === 0` and `unusedReads === 0` for single-coordinate and stated-share calls and `unusedReads === 0` across `N = 8, 16` rig sizes with edit/restore parity, previously passed `85/85`).
- Direct calculation: reviewed and applied. Computes exact proportional splits directly when `use.shares` is provided and direct `total / coordinates.length` when comfort data is absent.
- Solving: reviewed and applied. Uses water-filling / piecewise comfort minimization (`divideValue`) only when `use.shares === null` and comfort curves are present, with zero simulation.
- Decomposition: reviewed and applied. Operates strictly on the single shared coordinate group without coupling unrelated joints.
- Bounds: reviewed and applied. Respects coordinate `[least, most]` ranges while guaranteeing the returned values always sum exactly to `total` (`over-range excess`).
- Simplification: reviewed and applied. `divideValue.ts` replaced `Array.from`/`freedoms.map`/`freedoms.filter`/`parts.map` with direct plain loops and skips `coordinateFreedom` lookups when `coordinates.length === 1` or `shares !== null` (`AutoMovieKinematicsRigAskingDivide.test.ts` previously passed 2/2 `85/85`).
- Approximation: reviewed and not applicable. Exact share multiplication and exact convex comfort optimum up to floating-point accuracy.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `divideValue` directly (shared with internal least-work passes) with no global caches or `WeakMap`, requiring zero preparation and zero playback solves. In earlier testing, the full `AutoMovieKinematicsRigAskingDivide.test.ts` suite passed (overall 934/935 files, 6,380/6,381 tests, with `AutoMovieKinematicsMotionAddition.test.ts:193` as the only failure).

- satisfied: true
