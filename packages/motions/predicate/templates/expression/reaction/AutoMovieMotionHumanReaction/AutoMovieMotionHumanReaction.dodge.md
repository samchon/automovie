# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.dodge

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Delegates to AutoMovieMotionHumanStrike.step with direction right and one step for the authored step length, turn and guard, composing the striking template.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanReaction.dodge forwards the occurrence with the fixed right direction and single-step count to the strike-step template; the Motion compiler solves the step and guard.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanReaction.dodge declares: Delegates to AutoMovieMotionHumanStrike.step with direction right and one step for the authored step length, turn and guard, composing the striking template. The public SDK test packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.test.ts ("records both feet and the seat", "sport balance recovery plan", "Start the capture response at the scheduled disturbance cue") exercises this behavior through the public SDK and checks the compiled result.
