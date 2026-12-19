# src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.takeAKnee

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the held take-a-knee row from src/internal/standing-transitions/standingTransitionsTakeAKnee.ts#standingTransitionsTakeAKnee, composing AutoMovieMotionHumanEveryday.kneel with the authored placement, style and three-second hold.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanStandingTransitions.takeAKnee delegates to standingTransitionsTakeAKnee, which selects the held kneel row parameters; the kneel template declares the posture and the Motion compiler solves it.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStandingTransitions.takeAKnee declares: Returns the held take-a-knee row from src/internal/standing-transitions/standingTransitionsTakeAKnee.ts#standingTransitionsTakeAKnee, composing AutoMovieMotionHumanEveryday.kneel with the authored placement, style and three-second hold. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.
