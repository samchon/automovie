# src/services/AutoMovieKinematicsSurfaceRolling.ts#AutoMovieKinematicsSurfaceRolling.read

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the relation with its surfaces (rig and declaration), the movement and the second. The call path has 726 declarations in 415 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The rolling-contact spin and steering coordinate identification (`readRolling.ts`, `readRoller.ts`) cites Montana (1988) and Murray, Li & Sastry (1994) via `@reference`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. It keeps nothing between calls, its results and findings follow the order of its inputs, and what it cannot use is told as a finding or refusal, as its own tests named in the promise section show.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsSurfaceRolling.test.ts` (24 cases). The rolling cases use radii of 0.2 to 0.25 m alone; no case changes the scale. Repair: roll the same rigs at another size.

- satisfied: false

# src/services/AutoMovieKinematicsSurfaceRolling.ts#AutoMovieKinematicsSurfaceRolling.roll

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the relation with its surfaces (rig and declaration), the movement and the second. The call path has 1249 declarations in 718 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

It samples by an output frame rate: the call path reads FRAME_STEP (1/30 s, packages/geometry/src/motion/interpolation/AutoMovieGeometryMotionSampling.ts:19) where the clause wants spacing derived from the motion and its tolerance.

The call path writes 46 literal tolerance or limit lines with no comment that states origin, unit or scale, such as `packages/geometry/src/internal/quadratic-program/prepareKktFactor.ts:618`, `packages/geometry/src/internal/quadratic-program/prepareKktFactor.ts:656`, `packages/geometry/src/internal/quadratic-program/prepareKktFactor.ts:845`, `packages/geometry/src/internal/quadratic-program/prepareKktFactor.ts:846`, `packages/geometry/src/internal/quadratic-program/prepareKktFactor.ts:933`. Repair: derive each from the declared tolerance or state its origin where it is written.

The rolling, trailing and shared-turn computations cite no published method. Repair: add @reference.

Repair for the rate: derive the spacing from the curves and the declared tolerance.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Work is derived from an output frame rate: FRAME_STEP (1/30 s, packages/geometry/src/motion/interpolation/AutoMovieGeometryMotionSampling.ts:19) is read by `walkRolling` (packages/kinematics/src/internal/surface-rolling/walkRolling.ts). Repair: derive keys and checks from the motion and its tolerance.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsSurfaceRolling.test.ts` (24 cases). The rolling cases use radii of 0.2 to 0.25 m alone; no case changes the scale. Repair: roll the same rigs at another size.

- satisfied: false

# src/services/AutoMovieKinematicsSurfaceRolling.ts#AutoMovieKinematicsSurfaceRolling.place

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the relation with its surfaces (rig and declaration), the movement and the second. The call path has 627 declarations in 348 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The relative `SE(3)` placement of a round surface on the supporting side (`placeRolling.ts`, `placeRound.ts`) cites Murray, Li & Sastry (1994) via `@reference`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

It returns null without a finding where the movement is not known (packages/kinematics/src/services/AutoMovieKinematicsSurfaceRolling.ts, place), so an unresolved place is not reported. Repair: return a finding with the null.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No kinematics test calls this function. No test calls it, in kinematics or elsewhere. Repair: test it through this service on unrelated rigs, sizes and orientations.

- satisfied: false

# src/services/AutoMovieKinematicsSurfaceRolling.ts#AutoMovieKinematicsSurfaceRolling.prepareTouch

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the relation with its surfaces (rig and declaration), the movement and the second. The call path has 636 declarations in 349 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The rigid-body contact velocity and hold/roll/slide classification (`prepareTouching.ts`) cites Montana (1988) via `@reference`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

The returned reader runs nearest-point searches on the surfaces at each asked second. Repair: key the touch once, or declare it a solve.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/internal/surface-rolling/prepareTouching.test.ts` (5 cases). The touch cases keep one scale. Repair: add the same touch at another size.

- satisfied: false

# src/services/AutoMovieKinematicsSurfaceRolling.ts#AutoMovieKinematicsSurfaceRolling.follow

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the relation with its surfaces (rig and declaration), the movement and the second. The call path has 731 declarations in 415 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The cumulative contact-point slip integration along smooth stretches (`followRolling.ts`, `prepareRolling.ts`) cites Montana (1988) and Abramowitz & Stegun (1964) (3-point Gauss-Legendre quadrature) via `@reference`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. It keeps nothing between calls, its results and findings follow the order of its inputs, and what it cannot use is told as a finding or refusal, as its own tests named in the promise section show.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsSurfaceRolling.test.ts` (24 cases). The rolling cases use radii of 0.2 to 0.25 m alone; no case changes the scale. Repair: roll the same rigs at another size.

- satisfied: false
