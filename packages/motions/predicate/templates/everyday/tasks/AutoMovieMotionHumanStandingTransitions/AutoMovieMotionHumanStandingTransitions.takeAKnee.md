# src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.takeAKnee

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the held take-a-knee row from src/internal/standing-transitions/standingTransitionsTakeAKnee.ts#standingTransitionsTakeAKnee, composing AutoMovieMotionHumanEveryday.kneel with the authored placement, style and three-second hold.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanStandingTransitions.takeAKnee delegates to standingTransitionsTakeAKnee, which selects the held kneel row parameters; the kneel template declares the posture and the Motion compiler solves it.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test


AutoMovieMotionHumanStandingTransitions.takeAKnee declares lowering onto the requested knee support and holding for three seconds as the held row of AutoMovieMotionHumanEveryday.kneel. The public SDK test in packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.test.ts ("Each kneeling row bears on its knee and keeps its own hold and ending") compiles the takeAKnee row and checks its knee bearing, hold and ending through the public SDK.
