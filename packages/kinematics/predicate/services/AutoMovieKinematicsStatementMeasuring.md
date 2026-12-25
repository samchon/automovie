# src/services/AutoMovieKinematicsStatementMeasuring.ts#AutoMovieKinematicsStatementMeasuring.measure

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by one resolved statement, its tolerance and a pose or movement of its bodies. The call path has 1137 declarations in 663 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The frame residual cites mink, distances and angles (`measureDistance.ts`, `measureAngle.ts`) cite Murray, Li & Sastry (1994), rolling contact slips (`slipOver.ts`) cite Montana (1988), and covered-area / volume derivatives (`measureSeen.ts`) cite Nocedal & Wright (2006) via `@reference`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Code inspection (`packages/kinematics/src/internal/statement-measuring/measureStatement.ts:15-53`): stateless single-pose evaluation with no output-frame-rate sampling, sweeps only links above frames referenced by the statement (`prepareGround`, `sweepScene`), omits only unreadable rows while emitting explicit `ground.findings` and per-ask findings via `answerWith`, and returns deterministic rows and derivatives. Covered by `packages/kinematics/src/services/AutoMovieKinematicsStatementMeasuring.test.ts` (37 cases).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsStatementMeasuring.test.ts` (33 cases). Since CI commit d7d2963f66, 4 files of the call path, such as `packages/kinematics/src/internal/motion-measuring/walkPredicate.ts` changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false

# src/services/AutoMovieKinematicsStatementMeasuring.ts#AutoMovieKinematicsStatementMeasuring.follow

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by one resolved statement, its tolerance and a pose or movement of its bodies. The call path has 1081 declarations in 609 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

It samples by an output frame rate: the call path reads FRAME_STEP (1/30 s, packages/geometry/src/motion/interpolation/AutoMovieGeometryMotionSampling.ts:19) where the clause wants spacing derived from the motion and its tolerance.

Repair for the rate: derive the spacing from the curves and the declared tolerance.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Work is derived from an output frame rate: FRAME_STEP (1/30 s, packages/geometry/src/motion/interpolation/AutoMovieGeometryMotionSampling.ts:19) is read by `followTie` (packages/kinematics/src/internal/stated-ties/followTie.ts). Repair: derive keys and checks from the motion and its tolerance.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/internal/stated-ties/statedTies.test.ts` (4 cases). Since CI commit d7d2963f66, 3 files of the call path, such as `packages/kinematics/src/internal/motion-measuring/walkPredicate.ts` changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false
