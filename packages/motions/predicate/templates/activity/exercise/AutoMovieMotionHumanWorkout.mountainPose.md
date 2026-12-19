# src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.mountainPose

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Calls the public AutoMovieMotionHumanEveryday.stand template over the authored stand context with hold set to ten, returning the prepared mountain pose as a stand.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

mountainPose adds only the literal hold value ten to the supplied stand params and delegates to the Everyday.stand template; the stand's support, sway and cuts come from that template and the Motion compiler, with no local computation.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanWorkout.mountainPose declares: Calls the public AutoMovieMotionHumanEveryday.stand template over the authored stand context with hold set to ten, returning the prepared mountain pose as a stand. The public SDK feature cases in packages/motions/src/executable/cases/feature/exerciseFeatures.ts ("exercise", "workout", "dance") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
