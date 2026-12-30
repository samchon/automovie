# src/services/AutoMovieKinematicsMovementWriting.ts#AutoMovieKinematicsMovementWriting.measureStruts

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Audits non-stretching tie influences (`law.type === "tie"` and `law.stretch === null`) between led endpoints and reports warnings where the evaluated path length exceeds the tie length by more than `staging.staging.tolerance.distance` via `src/internal/piece-joining/measureStruts.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates frame evaluation to `frameMotion`, loose-part tracking to `followLoose`, curve sizing to `writeSize`, and length evaluation to `@automovie/geometry`. `src/services/AutoMovieKinematicsMovementWriting.test.ts` exercises `measureStruts` on `PERSON_LIFTS_STAGING`, `EXCAVATOR_DIGS_STAGING`, scaled/rotated two-post rigs with taut ties, and a four-body intermediate-pulley (`over`) staging with an unrelated bystander body (previously passed; the earlier Kinematics suite passed 935/935 files and 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Skips all statements except non-stretching ties (`influence.type === "influence" && influence.law.type === "tie" && influence.law.stretch === null`), skips zero/empty intervals, skips instants covered by loose simulation runs (`!isLed(second)`), and restricts `bendsOf` strictly to bodies referenced by each tie's `frames` over `life` (`AutoMovieKinematicsMovementWriting.test.ts` verifies `bystanderPlaceReads === 0` on an unrelated 4th body during pulley tie checking, previously passed).
- Direct calculation: reviewed and applied. Evaluates frame positions and sums Euclidean segment distances directly against the tie length curve without solving or simulating.
- Solving: reviewed and not applicable. Pure post-motion audit with zero solves or simulations.
- Decomposition: reviewed and applied. Audits each non-stretching tie statement independently over its own existence interval and frames.
- Bounds: reviewed and applied. Compares the worst observed overstretch strictly against `staging.staging.tolerance.distance` before emitting a `missed` warning.
- Simplification: reviewed and applied. `src/internal/piece-joining/measureStruts.ts` lazily caches `prepared` loose members (`movesIn`) and `groups = groupPieces(movement.pieces)` once across all tie statements and passes `frames.flatMap(bodiesOfFrame)` and `life` into `bendsOf` so unrelated bodies and out-of-window repeated knots are skipped (`bystanderPlaceReads === 0`, previously passed).
- Approximation: reviewed and not applicable. Performs zero curve fitting or surrogate interpolation; evaluates compiled frames and tie lengths directly via `frameMotion` and `readStagedCurve` at the exact staging moments and movement bends defined by `AutoMovieKinematicsMovementWriting.measureStruts` (`bystanderPlaceReads === 0` and exact overstretch parity verified in `AutoMovieKinematicsMovementWriting.test.ts` in earlier testing).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `frameMotion`, `followLoose`, `writeSize`, and call-local lazy `prepared` and `groups` (`groupPieces(movement.pieces)`) while restricting `bendsOf` to tie-referenced bodies over `life` (`bystanderPlaceReads === 0`), with no global caches or `WeakMap`, zero playback solves, and exact fresh-call parity (`AutoMovieKinematicsMovementWriting.test.ts`, previously passed).

- satisfied: true

# src/services/AutoMovieKinematicsMovementWriting.ts#AutoMovieKinematicsMovementWriting.stand

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Builds initial stationary `IAutoMovieResolvedPieces` for every body over its existence interval `[seconds[from], seconds[to]]` from resolved start transforms via `src/internal/piece-joining/standPieces.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates start placement to `placeStarts`, constant root curve creation to `standCurve`, and parted-link defaults to `standParted`. `src/services/AutoMovieKinematicsMovementWriting.test.ts` verifies `stand` on `PERSON_LIFTS_STAGING`, `EXCAVATOR_DIGS_STAGING`, scaled/rotated post rigs, stationary null coordinate curves, and muted `from === to` body skipping (previously passed; the earlier Kinematics suite passed 6,391/6,391).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Skips bodies with empty existence (`from === to`, verified by `zeroPieces.map(({ body }) => body)` equaling `[0]`) and stores coordinates as `null` curves backed by `still: values` rather than allocating per-coordinate constant curves (`pieces[0].coordinates.every((c) => c === null)`, previously passed).
- Direct calculation: reviewed and applied. Places body starts directly via `placeStarts` and writes constant root pieces without solving or simulating.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `stand`.
- Decomposition: reviewed and applied. Resolves starts once in `placeStarts`, then constructs each body's standing piece independently.
- Bounds: reviewed and not applicable. Exact constant curve creation.
- Simplification: reviewed and applied. `src/internal/piece-joining/standPieces.ts` indexes `starts.value.bodies` once into a `byBody` `Map` (`O(bodies)`) instead of linear `starts.value.bodies.find`.
- Approximation: reviewed and not applicable. Exact start poses.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `passes.sweepTree`/`passes.placeFrames`/`passes.startsOf` through `placeStarts`, indexes start poses by body in O(bodies), avoids allocating coordinate curves for stationary bodies, uses no global caches or `WeakMap`, requires zero playback solves, and matches fresh calls identically (`AutoMovieKinematicsMovementWriting.test.ts`, previously passed).

- satisfied: true

# src/services/AutoMovieKinematicsMovementWriting.ts#AutoMovieKinematicsMovementWriting.write

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Assembles a worked-out movement, loose simulation runs, opened joint loops, declared impacts, and optional point-trimmed prefixes into either a draft or named `IAutoMovieStagedMotion` via `src/internal/piece-joining/writeMovement.ts` -> `assembleMovement.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates unit-quaternion projection to `unitAttitude`, impact collection to `eventsOfImpacts`/`impactsOfRuns`, prefix trimming to `trimPrefixForPoint`, and motion writing to `AutoMovieKinematicsMotionWriting.draft` or `passes.writeMotion`. `src/services/AutoMovieKinematicsMovementWriting.test.ts` verifies named and draft writing across `PERSON_LIFTS_STAGING`, `EXCAVATOR_DIGS_STAGING`, custom scaled/rotated post rigs, truncated `end: 0.5`, loose impact events, and repeat parity (previously passed; the earlier Kinematics suite passed 6,391/6,391).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Skips `trimPrefixForPoint` when `props.point === undefined`, skips `cutAtImpacts` splitting when no impact events occur (`byBody.size === 0`), preserves unchanged piece objects when `unitAttitude` makes no adjustment, and routes draft calls (`name === null`) directly to `AutoMovieKinematicsMotionWriting.draft` (`AutoMovieKinematicsMovementWriting.test.ts`, previously passed).
- Direct calculation: reviewed and applied. Merges loose states, projects attitudes, splits pieces at impact seconds, and invokes motion writing directly without running solvers or simulations.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `write`.
- Decomposition: reviewed and applied. Separates loose-part merging, attitude normalization, impact splitting, left-start collection, prefix trimming, and final serialization.
- Bounds: reviewed and applied. Projects root attitudes against `staging.staging.tolerance.angle` and reports `projectionWarning` via `passes.tell` on excess drift.
- Simplification: reviewed and applied. `src/internal/piece-joining/assembleMovement.ts` pushes loose parts into mutable per-body arrays in place and deduplicates `stiffLoose` parts with a `Set` instead of quadratic spread copies and `.some`.
- Approximation: reviewed and applied. Attitude re-projection uses `staging.staging.tolerance.angle` with explicit warning fallback; impact splitting (`cutAtImpacts`) is exact via `cutPieces`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `passes.writeMotion` (when named), `AutoMovieKinematicsMotionWriting.draft` (when unnamed), `cutPieces`, and `unitAttitude`, uses no global caches or `WeakMap`, requires zero playback solves, and verifies named, draft, shortened `end`, impact-event, and repeat parity (`AutoMovieKinematicsMovementWriting.test.ts`, previously passed).

- satisfied: true
