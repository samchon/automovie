# src/services/AutoMovieKinematicsLoadReading.ts#AutoMovieKinematicsLoadReading.IReader.read

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Reads each relation's load at one second and side from a prepared reader using only mechanism, mass, contact, and geometry terms (no action, body-part, or object knowledge).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Evaluates single-instant relation loads through the prepared `prepareRelationLoads` reader -> `prepareLoads` -> hoisted `prepareBearingMeasure` -> `AutoMovieKinematicsMassSupport.measure` with tolerance-derived adaptive contact subdivision and no `FRAME_STEP`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

The prepared occurrence index retains a failed lookup with the address of the statement. The public regression in `AutoMovieKinematicsLoadReading.test.ts` checks that an unresolved holding relation gives `unknown` on the left of its end and `null` on the right. The stationary regression compares returned vectors with one-shot readings on both sides of the phase boundaries, checks distinct ownership and counts mass access through preparation and playback. It also checks that an impact retains instantaneous evaluation.

In a paired run against `115df9a97d`, 51 repetitions of nine reads on the same 480 kg stationary rig required one support solve instead of 306. Both versions prepared the contact topology once, read 4708.8 N while active and returned `null` while inactive. Motion with changing support still requires separate work to avoid solves during playback.

- satisfied: false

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

`prepareRelationLoads.ts` builds the context and occurrence map once per motion, including missing addresses. `standingLoads.ts` checks that every curve is exactly constant and all placement, existence and relation changes agree with phase boundaries. A plain begin or end is allowed there. An influence, prescribed load, impulse, speed condition, changing curve or other event leaves the reader on the dynamic path. The adjacent-second test checks an acceleration change despite a displacement smaller than the distance tolerance. Phase contacts for changing motion are still constructed on first use.

- satisfied: false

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

`findLoadOver.ts` tests both sides of interior motion cuts in time order. It narrows a witnessed threshold crossing by bisection until the declared time tolerance or consecutive binary64 seconds. The initial schedule also includes picture observations. An excursion between them can still escape detection.

The call path writes 41 literal tolerance or limit lines with no comment that states origin, unit or scale, such as `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:172`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:198`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:412`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:422`, `packages/kinematics/src/internal/mass-movement/fitContactWay.ts:198`. Repair: derive each from the declared tolerance or state its origin where it is written.

Repair for the rate: derive the spacing from the curves and the declared tolerance.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

The adjacent-seconds test in `AutoMovieKinematicsLoadReading.test.ts` uses a 480 kg body whose force rises past 4900 N only on the left of the second cut. Both the narrow and wide windows return that cut. An unknown occurrence or an absent relation number returns a missing reason. In one stationary phase with constant cubics and fixed frames, `hasStandingLoads` allows the whole schedule to use one evaluation. The work test compares the mass reads of a full below-limit search against a search that stops at its first observation. Moving and multiphase searches still need separate evidence for repeated contact solves.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsLoadReading.test.ts` (2 cases). Since CI commit d7d2963f66, 13 files of the call path, such as `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts` changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false
