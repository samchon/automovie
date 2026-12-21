# src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.reactToCue

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares a group cue reaction through src/internal/group/prepareGroupReaction.ts#prepareGroupReaction, composing gesture operations and a lookAt declaration after a wait declared as the performer's simple reaction latency to the seen cue; the Motion compiler draws the latency and solves the reaction.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanGroup.reactToCue delegates to prepareGroupReaction, which combines AutoMovieMotionHumanGesture.prepareStroke, declareHumanTargetFrame and GROUP_REACTION/GROUP_REACTION_GESTURES data into declarations without computing the glance or body pose.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"bearPerson, borne, bearing and reactToCue declare valid human action programs"` in `packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.test.ts` verifies `AutoMovieMotionHumanGroup.reactToCue` builds a valid human action program admitted through `AutoMovieCompiler.motion.program`. Played reaction-time cue playback is exercised by feature case `group-react-to-cue` rather than this unit test.
