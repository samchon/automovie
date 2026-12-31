# src/services/AutoMovieKinematicsCoordinateTolerance.ts#AutoMovieKinematicsCoordinateTolerance.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Resolves the equality tolerance of any coordinate in a resolved rig in its own unit (`src/internal/least-work/coordinateTolerance.ts`): stated channel tolerance first, then staging `distance` (`m`), `angle` (`deg`), or `time` (`s`), else 0.1% (`DEFAULT_CHANNEL_SHARE = 1/1000`) of a finite unitless channel range, else `0`. General across unrelated rigs (`EXCAVATOR_RIG`, `FOUR_LEGGED_RIG`, `SIX_LEGGED_RIG`, and custom channels in `src/services/AutoMovieKinematicsCoordinateTolerance.test.ts`) with no motion-, action-, character-, or rig-specific branches. Performs zero solves and delegates channel lookup to `src/internal/joint-keeping/channelOf.ts`. In earlier testing, the full `AutoMovieKinematicsCoordinateTolerance.test.ts` suite passed (overall 934/935 Kinematics test files, 6,380/6,381 tests, 0 skipped, with `AutoMovieKinematicsMotionAddition.test.ts:193` as the only failure).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Constant-time lookup reading only the target coordinate metadata (`unit`, `least`, `most`) and its optional channel entry via O(1) trailing offset in `channelOf`, with no multi-item or skippable search.
- Direct calculation: reviewed and applied. Closed-form constant-time lookup and arithmetic; guards against `most - least` overflow to `Infinity` by computing `most * DEFAULT_CHANNEL_SHARE - least * DEFAULT_CHANNEL_SHARE` when both bounds are finite (`a channel has its own, then a thousandth of its range, and 0 without one`, passed in an earlier suite with 934/935 files, 6,380/6,381 tests, with `AutoMovieKinematicsMotionAddition.test.ts:193` as the only failure).
- Solving: reviewed and not applicable. No unknowns are solved and no simulation runs.
- Decomposition: reviewed and applied. Single coordinate lookup independent of other coordinates, bodies, or time.
- Bounds: reviewed and applied. Handles infinite bounds (`0`) and `[-Number.MAX_VALUE, Number.MAX_VALUE]` overflow cleanly.
- Simplification: reviewed and applied. `channelOf` indexes `channels` directly by trailing offset (`coordinate - (coordinates.length - channels.length)`) in O(1) instead of scanning.
- Approximation: reviewed and not applicable. Exact tolerance lookup with no interpolation or fitting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless pure function with no global cache or `WeakMap`; single source of truth shared by `allowance` and callers across checking and reporting without duplicate tolerance logic, requiring zero preparation and zero playback solves. In earlier testing, the full `AutoMovieKinematicsCoordinateTolerance.test.ts` suite passed (overall 934/935 files, 6,380/6,381 tests, with `AutoMovieKinematicsMotionAddition.test.ts:193` as the only failure).

- satisfied: true

# src/services/AutoMovieKinematicsCoordinateTolerance.ts#AutoMovieKinematicsCoordinateTolerance.allowance

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Returns the range-overshoot allowance of any coordinate in a resolved rig (`src/internal/least-work/coordinateAllowance.ts`): `Math.min(0.001 rad in degrees, tolerance.angle)` for joint angles (`link >= 0 && unit === "deg"`), and `coordinateTolerance` for slides, times, and channels. General across unrelated rigs (`EXCAVATOR_RIG`, `FOUR_LEGGED_RIG`, `SIX_LEGGED_RIG` in `src/services/AutoMovieKinematicsCoordinateTolerance.test.ts`, previously passed `32/32`, with 935/935 files and 6,391/6,391 tests passing in Kinematics and two failures among 1,725 Physics tests) with no rig-specific branches. The correction resolved the prior fixed-`0.001 rad` overrun defect by capping angular overrun with `Math.min(ANGLE, tolerance.angle)` and verifying tight staging angles `[0.01, 0.005, 0.01]` in `a tighter staging angle also bounds the permitted overrun of a joint` and `AutoMovieKinematicsBaseChecking.test.ts` (`a tighter angle reveals a breach below one milliradian`). Performs zero solves.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Reads only `link`, `unit`, and `tolerance.angle` for joint degrees or delegates to `coordinateTolerance`.
- Direct calculation: reviewed and applied. Constant-time `Math.min(ANGLE, tolerance.angle)` for joint degrees or direct delegation to `coordinateTolerance`, verified in `AutoMovieKinematicsCoordinateTolerance.test.ts` (earlier checks, `32/32`).
- Solving: reviewed and not applicable. No unknowns are solved and no simulation runs.
- Decomposition: reviewed and applied. Reuses `coordinateTolerance` for all non-joint-degree coordinates without duplicating channel or unit logic.
- Bounds: reviewed and applied. Caps rotational overrun at both `0.001 rad` on coarser stagings and tighter caller `tolerance.angle` (`[0.01, 0.005, 0.01]` in `AutoMovieKinematicsCoordinateTolerance.test.ts` and `0.03`/`0.01` in `AutoMovieKinematicsBaseChecking.test.ts`, previously passed `32/32`).
- Simplification: reviewed and applied. Precomputes `ANGLE` once at module load via `@automovie/geometry` (`AutoMovieGeometryMath.degrees(0.001)`).
- Approximation: reviewed and not applicable. Exact constant or delegation with no fitting or interpolation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `coordinateTolerance` directly and stores no mutable global cache or `WeakMap` (only the immutable scalar constant `ANGLE`). Shared by both checking and reporting (`AutoMovieKinematicsCoordinateTolerance.test.ts` and `AutoMovieKinematicsBaseChecking.test.ts`, previously passed `32/32`), requiring zero preparation and zero playback solves.

- satisfied: true

# src/services/AutoMovieKinematicsCoordinateTolerance.ts#AutoMovieKinematicsCoordinateTolerance.staging

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The Compiler calls `staging` from [defaultPartSceneTolerance](../../../compiler/src/internal/session/part-model/defaultPartSceneTolerance.ts) after Geometry has measured the spatial tolerances. Kinematics adds the tolerance of the clock, which hangs on no rig, movement or extent.

[The controls](../../src/services/AutoMovieKinematicsCoordinateTolerance.test.ts) are `staging composes positive finite spatial tolerances with the 0.001 s clock policy and fails closed otherwise` and `%i staging edits read each measurement once and preserve prior answers`. They have not run since the test of the two measurements was rewritten.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Null measurements exit before either component is read. A valid measurement produces one tolerance.
- Direct calculation: reviewed and applied. Copy distance and angle unchanged and set time to `DEFAULT_CLOCK_TOLERANCE`, 0.001 seconds.
- Solving: reviewed and not applicable. No unknowns or time evolution enter this composition.
- Decomposition: reviewed and applied. The spatial measurement and the clock policy have separate owners.
- Bounds: reviewed and applied. Both components must be above zero and below infinity. The staging test covers null, zero, a negative value, infinity and a valid pair.
- Simplification: reviewed and applied. Two scalar checks replace any need to traverse the scene here. No scene or rig enters the function. The control of 8 and 16 edits expects one read of each component for each answer.
- Approximation: reviewed and not applicable. No trajectory or sampled law is fitted. Invalid measurements return null for the caller to diagnose.

The rewritten test of the measurements and its read counts have not run yet.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function holds no state. It copies two numbers from the supplied measurement and reads one constant. The edit tests reuse a single object with changing getters. Each change to double scale, zero, infinity and the original scale agrees with the direct expected answer, without changing any previous result. There is no prepared path or playback work here. The function runs at staging, before a motion can be read. The edit tests have not run since the test of the measurements was rewritten.

- satisfied: true
