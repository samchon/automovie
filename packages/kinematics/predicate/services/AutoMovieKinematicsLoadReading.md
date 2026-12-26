# src/services/AutoMovieKinematicsLoadReading.ts#AutoMovieKinematicsLoadReading.IReader.read

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Reads each relation's load at one second and side from a prepared reader using only mechanism, mass, contact, and geometry terms (no action, body-part, or object knowledge).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Evaluates single-instant relation loads through the prepared `prepareRelationLoads` reader -> `prepareLoads` -> hoisted `prepareBearingMeasure` -> `AutoMovieKinematicsMassSupport.measure` with tolerance-derived adaptive contact subdivision and no `FRAME_STEP`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

Uses only the prepared motion context, collision-free occurrence index, and hoisted bearing preparation owned by the reader instance (no module-level state and no per-timestamp re-preparation); returns `null` when a relation is inactive or non-bearing and `{ type: "unknown", missing }` when unresolved.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Covered by `AutoMovieKinematicsLoadReading.test.ts` (distinct `passes` occurrence resolution and single-preparation guard across timestamps) and `AutoMovieCompilerStagingCompilation.test.ts`; awaiting full CI run on head.

- satisfied: false

# src/services/AutoMovieKinematicsLoadReading.ts#AutoMovieKinematicsLoadReading.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Prepares single-motion context, collision-free occurrence indexing over `address.path` and `address.passes`, and bearing preparation using only mechanism and geometry terms (no action, body-part, or object knowledge).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Builds the measurement context, occurrence index, and `prepareBearingMeasure` once through `prepareRelationLoads`, and evaluates each timestamp through `prepareLoads` and `AutoMovieKinematicsMassSupport.measure` using tolerance-derived adaptive contact subdivision with no `FRAME_STEP`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human`, or deep physics or geometry import; hoists preparation once per motion so repeated timestamp reads avoid rebuilding context, pieces, occurrence maps, and bearing tables, and reports unresolved loads as `{ type: "unknown", missing }`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

New public entry point covered by `AutoMovieKinematicsLoadReading.test.ts` (including repeated-occurrence `passes` disambiguation and single-preparation guard across timestamps); awaiting full CI run on head.

- satisfied: false

# src/services/AutoMovieKinematicsLoadReading.ts#AutoMovieKinematicsLoadReading.read

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by one relation of a motion, the masses and contact surfaces of the rigs and the second. The call path has 1508 declarations in 882 files of kinematics, physics and geometry.

A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk); `isOneLimb` in `packages/kinematics/src/internal/contact-placing/listTaken.ts` was renamed to `isOnOwnChain`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Evaluates single-instant relation loads through `readRelationLoads` -> `prepareLoads` -> `prepareBearingMeasure` -> `preparePhaseContacts` (`fitContactWay.ts` adaptive Hermite subdivision derived from declared tolerances, no `FRAME_STEP`) and `AutoMovieKinematicsMassSupport.measure`. Every internal numerical tolerance and limit in the call path states its origin, unit, and scale (`a89d772a9c`, `ee127a759f`, and `fitContactWay.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Code inspection (`packages/kinematics/src/internal/motion-measuring/{readRelationLoads,prepareLoads,measureBearing,prepareBearingMeasure}.ts` and `mass-movement/fitContactWay.ts`): stateless per-instant load evaluation with call-local caching per body group and zero output-frame-rate sampling; returns `null` for inactive/non-bearing relations and explicit `{ type: "unknown", missing }` entries whenever a body, influence, or feasible bearing load is unresolved. Covered by `AutoMovieKinematicsLoadReading.test.ts` and `AutoMovieKinematicsLoadReading.stance.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsLoadReading.stance.test.ts` (3 cases), `packages/kinematics/src/services/AutoMovieKinematicsLoadReading.test.ts` (2 cases). Since CI commit d7d2963f66, 13 files of the call path, such as `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts` changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false

# src/services/AutoMovieKinematicsLoadReading.ts#AutoMovieKinematicsLoadReading.over

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by one relation of a motion, the masses and contact surfaces of the rigs and the second. The call path has 1513 declarations in 887 files of kinematics, physics and geometry.

A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk); `isOneLimb` in `packages/kinematics/src/internal/contact-placing/listTaken.ts` was renamed to `isOnOwnChain`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

It samples by an output frame rate: the call path reads FRAME_STEP (1/30 s, packages/geometry/src/motion/interpolation/AutoMovieGeometryMotionSampling.ts:19) where the clause wants spacing derived from the motion and its tolerance.

The call path writes 41 literal tolerance or limit lines with no comment that states origin, unit or scale, such as `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:172`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:198`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:412`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:422`, `packages/kinematics/src/internal/mass-movement/fitContactWay.ts:198`. Repair: derive each from the declared tolerance or state its origin where it is written.

Repair for the rate: derive the spacing from the curves and the declared tolerance.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Work is derived from an output frame rate: FRAME_STEP (1/30 s, packages/geometry/src/motion/interpolation/AutoMovieGeometryMotionSampling.ts:19) is read by `seenSeconds` (packages/kinematics/src/internal/motion-measuring/seenSeconds.ts). Repair: derive keys and checks from the motion and its tolerance.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsLoadReading.test.ts` (2 cases). Since CI commit d7d2963f66, 13 files of the call path, such as `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts` changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false
