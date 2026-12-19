# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.wrapBandage

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared bandage pass from src/internal/physical-care/wrapLimb.ts#wrapLimb for the held roll, site, limb frame, path and seconds, composing the limb-relative course, turn and grip declarations for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanTasks.wrapBandage delegates to wrapLimb, which emits the authored waypoint path, timed transport and persistent roll grip declarations; the Motion compiler solves the hand and roll motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanTasks.wrapBandage declares: Returns the prepared bandage pass from src/internal/physical-care/wrapLimb.ts#wrapLimb for the held roll, site, limb frame, path and seconds, composing the limb-relative course, turn and grip declarations for the Motion compiler. The public SDK test packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.test.ts ("tasks work craft plans", "held tool strokes", "refuses missing sites, collapsed pulls and simultaneous digit keys") exercises this behavior through the public SDK and checks the compiled result.
