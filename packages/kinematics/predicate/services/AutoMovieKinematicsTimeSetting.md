# src/services/AutoMovieKinematicsTimeSetting.ts#AutoMovieKinematicsTimeSetting.open

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Inspects a resolved staging to list open (unresolved) events, statement cuts, and time readers before moment scheduling (`src/internal/schedule-setting/openMoments.ts`). Contains no motion-, action-, character-, or rig-specific branches. Verified across unrelated stagings (`PERSON_LIFTS_STAGING`, `HORSE_TROTS_STAGING`, `EXCAVATOR_DIGS_STAGING`, `stageSixLegged`), open-ended reader skip, and edit/restore parity in `src/services/AutoMovieKinematicsTimeSetting.test.ts` (earlier results across 935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Skips `listReaders` completely when `staging.staging.end === undefined` (`openedNoEnd.readers` is `[]`, verified in `AutoMovieKinematicsTimeSetting.test.ts`, previously passed) and returns empty collections when no events or cuts exist.
- Direct calculation: reviewed and applied. Extracts events, cuts, and readers in a direct structural pass over the staging with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `open`.
- Decomposition: reviewed and applied. Separates structural moment inventory (`open`) from schedule solving (`set`) and settled staging rewriting (`settle`).
- Bounds: reviewed and not applicable. Exact structural extraction.
- Simplification: reviewed and applied. `src/internal/schedule-setting/openMoments.ts` populates `events` and `cuts` directly in plain `for` loops without nested `flatMap` or `Array.from(cuts)` wrapper arrays.
- Approximation: reviewed and not applicable. Exact structural inventory.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Pure stateless extractor reused by `setTimes` in plain loops with no global caches or `WeakMap`, zero playback solves, and verified edit/restore parity (`AutoMovieKinematicsTimeSetting.test.ts`, previously passed).

- satisfied: true

# src/services/AutoMovieKinematicsTimeSetting.ts#AutoMovieKinematicsTimeSetting.set

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Schedules declared and open moments across a staging, coupling moment-time constraints with step duration requests (`IAskedDuration`) and settling the timed staging (`src/internal/schedule-setting/setTimes.ts` -> `runSetTimes`, calling `cutSchedule.ts`). Contains no motion-, action-, character-, or rig-specific branches. Delegates moment-time solving to `AutoMovieKinematicsMomentTimes`, open-moment scanning to `openMoments`, phase grouping to `cutSchedule` -> `groupMoments` (with mandatory `statements` and `bodies` so `set.from`, numeric `body.pickup`, and keyed relation scalars stay unmerged at tolerance boundaries, `#9043`), and staging settlement to `settleMoments`. Previously checked in `src/services/AutoMovieKinematicsTimeSetting.test.ts` (previously passed), `src/internal/schedule-setting/cutSchedule.test.ts` (`16/16` in earlier testing), and the earlier suite (935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Reuses one `IPreparedTimes` structure internally across retiming rounds inside `runSetTimes`, skips `findReads` when `reads` are supplied, and stops as soon as all moments settle or an unsatisfiable/cyclic time conflict is diagnosed (`AutoMovieKinematicsTimeSetting.test.ts` verifies `solveCalls === 1`, `findReadsCalls === 0`, and `readHoldersCalls === 1` on `PERSON_LIFTS_STAGING`, passed).
- Direct calculation: reviewed and applied. Solves purely declared moments directly without invoking leg/way replay when no open events or duration changes require it.
- Solving: reviewed and applied. Iteratively resolves unknown event moments and duration requests via `AutoMovieKinematicsMomentTimes` and caller-supplied pass callbacks only when moments remain open or legs request new durations.
- Decomposition: reviewed and applied. Separates structural extraction (`openMoments`), moment constraint solving (`AutoMovieKinematicsMomentTimes`), and settled staging projection (`settleMoments`).
- Bounds: reviewed and applied. Enforces staging duration, moment ordering, and retiming convergence bounds, forwards `staging.bodies` in `cutSchedule.ts` -> `groupMoments` (#9043) so solved `set.from`, `body.pickup`, and keyed relation-scalar instants are not merged into nearby contacts within `nearestCut(tolerance.time)` (verified in `cutSchedule.test.ts` `9/9`), and reports findings when constraints conflict.
- Simplification: reviewed and applied. Internal `IPreparedTimes` avoids rebuilding `openMoments`, `momentKeys`, and `rigWeights` across retiming iterations within one `set` call; workspace scan confirmed internal `playLeg.ts` is the sole production caller of `TimeSetting.set` (one call per leg with no external repeated caller, so keeping the public export unchanged avoids unnecessary public API churn).
- Approximation: reviewed and applied. Event-time root finding inherits staging time tolerances from `AutoMovieKinematicsMomentTimes` and meeting-time finders (`AutoMovieKinematicsTimeSetting.test.ts` `3/3` and `cutSchedule.test.ts` `9/9` previously passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `IPreparedTimes` across internal retiming passes and threads `passes` callbacks explicitly with no global caches or `WeakMap`, requiring zero playback solves; internal `playLeg.ts` is the sole production caller of `set`. `src/services/AutoMovieKinematicsTimeSetting.test.ts` (`set bounds solveTimes/findReads/readHolders work counts, reuses prepared inputs across internal retiming, and preserves edit/restore parity`) verifies `solveCalls === 1`, `findReadsCalls === 0`, `readHoldersCalls === 1`, duration-bound edit response, and exact restore parity against fresh `set` (`3/3` passed alongside `cutSchedule.test.ts` `9/9`).

- satisfied: true

# src/services/AutoMovieKinematicsTimeSetting.ts#AutoMovieKinematicsTimeSetting.settle

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Projects solved moment seconds onto a resolved staging, muting statements whose start moment resolved to `Infinity` (never reached) and filtering unreachable cuts (`src/internal/schedule-setting/settleMoments.ts`). Contains no motion-, action-, character-, or rig-specific branches. Verified across unrelated stagings, time scales `[0.1, 25]`, identity passthrough, and restore parity in `src/services/AutoMovieKinematicsTimeSetting.test.ts` (earlier results across 935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Fast-paths `if (!bodiesChanged && !statementsChanged) return staging;` returning the identical input staging reference with zero object copying when no moment is `Infinity` and no cuts are removed (`AutoMovieKinematicsTimeSetting.test.ts` asserts `settle(onceSettled, finiteSeconds) === onceSettled`, previously passed).
- Direct calculation: reviewed and applied. Single linear pass over bodies and statements with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `settle`.
- Decomposition: reviewed and applied. Cleanly separates settled-staging rewriting from moment solving (`set`).
- Bounds: reviewed and not applicable. Exact reachability check (`isNever` against `Infinity`).
- Simplification: reviewed and applied. Identity fast path avoids cloning unchanged stagings, and `src/internal/schedule-setting/settleMoments.ts` reuses one shared `empty = new Int32Array(0)` across all muted statements.
- Approximation: reviewed and not applicable. Exact boolean reachability projection.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Returns the original `staging` reference unchanged whenever no body or statement is altered (`settle(onceSettled, finiteSeconds) === onceSettled`), reuses one `empty = new Int32Array(0)` for muted statements, uses no global caches or `WeakMap`, requires zero playback solves, and preserves exact restore parity (`AutoMovieKinematicsTimeSetting.test.ts`, previously passed).

- satisfied: true
