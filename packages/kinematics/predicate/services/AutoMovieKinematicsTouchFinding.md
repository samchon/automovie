# src/services/AutoMovieKinematicsTouchFinding.ts#AutoMovieKinematicsTouchFinding.find

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the played movement, the matter of the bodies and the touches found before. The call path has 1674 declarations in 974 files of kinematics, physics and geometry.

A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk); `isOneLimb` in `packages/kinematics/src/internal/contact-placing/listTaken.ts` was renamed to `isOnOwnChain`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

It samples by an output frame rate: the call path reads FRAME_STEP (1/30 s, packages/geometry/src/motion/interpolation/AutoMovieGeometryMotionSampling.ts:19) where the clause wants spacing derived from the motion and its tolerance.

The call path writes 42 literal tolerance or limit lines with no comment that states origin, unit or scale, such as `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:172`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:198`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:412`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:422`, `packages/kinematics/src/internal/mass-movement/fitContactWay.ts:198`. Repair: derive each from the declared tolerance or state its origin where it is written.

Repair for the rate: derive the spacing from the curves and the declared tolerance.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Work is derived from an output frame rate: FRAME_STEP (1/30 s, packages/geometry/src/motion/interpolation/AutoMovieGeometryMotionSampling.ts:19) is read by `seenSeconds` (packages/kinematics/src/internal/motion-measuring/seenSeconds.ts). Repair: derive keys and checks from the motion and its tolerance.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsTouchFinding.test.ts` (1 case). Verifies `find`, `lay`, `count`, and `drop` across unrelated stagings (`person`, `excavator`) and time scales (`0.1`, `10`); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsTouchFinding.ts#AutoMovieKinematicsTouchFinding.lay

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the played movement, the matter of the bodies and the touches found before. The call path has 23 declarations in 16 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: appends the found touches as statements and moments and reads the dependencies again. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsTouchFinding.test.ts` (1 case). Verifies `find`, `lay`, `count`, and `drop` across unrelated stagings (`person`, `excavator`) and time scales (`0.1`, `10`); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsTouchFinding.ts#AutoMovieKinematicsTouchFinding.keep

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the played movement, the matter of the bodies and the touches found before. The call path has 5 declarations in 4 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: keeps the touches before the first moment that moved and those that hang on a moment. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsTouchFinding.test.ts` (1 case). Verifies `keep` retains unchanged touches and prunes later unanchored touches across time scales (`0.1`, `10`); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsTouchFinding.ts#AutoMovieKinematicsTouchFinding.count

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the played movement, the matter of the bodies and the touches found before. The call path has 6 declarations in 5 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: adds or removes one round for each touch and never falls below zero. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsTouchFinding.test.ts` (1 case). Verifies `find`, `lay`, `count`, and `drop` across unrelated stagings (`person`, `excavator`) and time scales (`0.1`, `10`); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsTouchFinding.ts#AutoMovieKinematicsTouchFinding.drop

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the played movement, the matter of the bodies and the touches found before. The call path has 7 declarations in 7 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: removes what speaks of statements and moments that touches added. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsTouchFinding.test.ts` (1 case). Verifies `find`, `lay`, `count`, and `drop` across unrelated stagings (`person`, `excavator`) and time scales (`0.1`, `10`); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true
