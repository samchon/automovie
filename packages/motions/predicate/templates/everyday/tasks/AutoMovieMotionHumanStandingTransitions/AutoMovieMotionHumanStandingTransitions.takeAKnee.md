# src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.takeAKnee

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the held take-a-knee row from src/internal/standing-transitions/standingTransitionsTakeAKnee.ts#standingTransitionsTakeAKnee, composing AutoMovieMotionHumanEveryday.kneel with the authored placement, style and three-second hold.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanStandingTransitions.takeAKnee delegates to standingTransitionsTakeAKnee, which selects the held kneel row parameters; the kneel template declares the posture and the Motion compiler solves it.
