# src/services/AutoMovieKinematicsMotionBounding.ts#AutoMovieKinematicsMotionBounding.bound

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the curves of a motion, the link tree, solids and loose points of the rigs and the interval. The call path has 258 declarations in 149 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: bounds from the curve coefficients: derivative bounds along the links (Pinocchio), Bezier control hulls (Drake) and the hpp-core margin, each cited; its constants are relative rounding widenings and a stated number of halvings. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Code inspection (`packages/kinematics/src/internal/staged-motion/boundMotion.ts:48-137`): bounds bodies over curve coefficients and knots inside the interval (`cutChain`) rather than output frame rates, prunes only unasked bodies, emits `range` findings for clipped intervals and `reference` findings for unknown body indices while bounding all valid bodies, and omits any body with an unbounded attitude alongside an `undecided` finding via `answerWith`. Covered by `packages/kinematics/src/services/AutoMovieKinematicsMotionBounding.test.ts` and `reportPairs.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/internal/staging-reporting/reportPairs.test.ts` (3 cases), `packages/kinematics/src/services/AutoMovieKinematicsMotionBounding.test.ts` (16 cases), `packages/kinematics/src/services/AutoMovieKinematicsMotionWriting.parted.test.ts` (5 cases). Since CI commit d7d2963f66, 5 files of the call path, such as `packages/kinematics/src/internal/staged-motion/boundMotion.ts` changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false
