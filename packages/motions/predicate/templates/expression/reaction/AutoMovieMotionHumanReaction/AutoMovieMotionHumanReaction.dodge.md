# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.dodge

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Delegates to AutoMovieMotionHumanStrike.step with direction right and one step for the authored step length, turn and guard, composing the striking template.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanReaction.dodge forwards the occurrence with the fixed right direction and single-step count to the strike-step template; the Motion compiler solves the step and guard.
