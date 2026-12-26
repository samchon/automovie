# src/services/AutoMovieKinematicsSkinKeys.ts#AutoMovieKinematicsSkinKeys.choose

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the skin of a model (rig), the curves of one body and the interval. The call path has 673 declarations in 380 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

It samples by an output frame rate: the call path reads FRAME_STEP (1/30 s, packages/geometry/src/motion/interpolation/AutoMovieGeometryMotionSampling.ts:19) where the clause wants spacing derived from the motion and its tolerance.

The call path writes 8 literal tolerance or limit lines with no comment that states origin, unit or scale, such as `packages/geometry/src/internal/implicit-surface/prepareImplicitRegions.ts:112`, `packages/geometry/src/internal/skinning/pressFlatShift.ts:96`, `packages/geometry/src/internal/implicit-surface/prepareRegionSurface.ts:505`, `packages/geometry/src/internal/skinning/prepareSkinPoisson.ts:102`, `packages/geometry/src/internal/fast-winding/buildFastWindingBvh.ts:21`. Repair: derive each from the declared tolerance or state its origin where it is written.

Repair for the rate: derive the spacing from the curves and the declared tolerance.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Work is derived from an output frame rate: FRAME_STEP (1/30 s, packages/geometry/src/motion/interpolation/AutoMovieGeometryMotionSampling.ts:19) is read by `chooseSkinKeys` (packages/kinematics/src/internal/skin-keys/chooseSkinKeys.ts). Repair: derive keys and checks from the motion and its tolerance.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsSkinKeys.test.ts` (6 cases). Verifies `choose` on both a 2 m folding tube and an unrelated 10 m (`5x` scale) rectangular hinged beam bent about `+Z`; verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsSkinKeys.ts#AutoMovieKinematicsSkinKeys.cut

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the skin of a model (rig), the curves of one body and the interval. The call path has 25 declarations in 24 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: copies the curves of one body over the interval into a motion of its own. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsSkinKeys.test.ts` (6 cases). Verifies `cut` and `follow` on both a 2 m folding tube and an unrelated 10 m (`5x` scale) rectangular hinged beam bent about `+Z`; verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsSkinKeys.ts#AutoMovieKinematicsSkinKeys.follow

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the skin of a model (rig), the curves of one body and the interval. The call path has 87 declarations in 58 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: maps the joints of the model rig onto the coordinates of the body rig by id. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsSkinKeys.test.ts` (6 cases). Verifies `cut` and `follow` on both a 2 m folding tube and an unrelated 10 m (`5x` scale) rectangular hinged beam bent about `+Z`; verified passing via `--maxWorkers=1` Vitest.

- satisfied: true
