# src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.manoeuvre

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns member frames from src/internal/group/groupManoeuvre.ts#groupManoeuvre, declaring the drill rule, formations, gait and cited wheel/interval data for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanGroup.manoeuvre delegates to groupManoeuvre, which resolves HUMAN_MANOEUVRES data and passes formation frames through declareGroupFrames and declareGroupWalker declarations without solving paths.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanGroup.manoeuvre declares one part per member with the chosen drill or authored rule, gait, pivot, timing, room and arrival rule. The public SDK test 'declares a manoeuvre per member with its named or authored drill, gait, pivot and arrival rule' in packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.test.ts verifies the square drill, custom rule, landing arrival, member frames and deterministic repeats.
