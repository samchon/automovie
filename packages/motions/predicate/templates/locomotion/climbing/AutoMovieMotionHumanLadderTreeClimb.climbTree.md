# src/templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb.ts#AutoMovieMotionHumanLadderTreeClimb.climbTree

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Delegates tree climbing to climbCourse with a branches route naming the authored tree and destination, returning the prepared climb.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

climbTree only packages the literal branches route from props and calls climbCourse, which declares the climb operand over the seconds parameter and compiles through prepareBuiltinMotion; branch selection and hand-foot placement are compiler work.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanLadderTreeClimb.climbTree declares: Delegates tree climbing to climbCourse with a branches route naming the authored tree and destination, returning the prepared climb. The public SDK feature cases in packages/motions/src/executable/cases/feature/climbFeatures.ts ("climb-ledge-hang", "hang", "climb-scramble-ledge") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
