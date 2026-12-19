# src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.dance

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Dispatches the authored dance kind to danceTurn for spin and underarm turns or danceFigure for step-touch, box step, bounce and sway, returning the prepared dance with its beat cues.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

dance only switches on the literal figure kind; danceFigure and danceTurn build beat phases through the Phases.beatSequence primitive, footwork or support declarations, pose keys, optional gesture strokes and cuts, then bind them through performLayered to one of its module-constant compiled compositions; the compiler solves every footfall, sway, turn and pose.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanWorkout.dance declares: Dispatches the authored dance kind to danceTurn for spin and underarm turns or danceFigure for step-touch, box step, bounce and sway, returning the prepared dance with its beat cues. The public SDK feature cases in packages/motions/src/executable/cases/feature/exerciseFeatures.ts ("exercise", "workout", "dance") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
