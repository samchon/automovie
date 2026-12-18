# src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.reactToCue

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares a group cue reaction through src/internal/group/prepareGroupReaction.ts#prepareGroupReaction, composing gesture operations and a lookAt declaration with authored reaction delay; the Motion compiler solves the reaction.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanGroup.reactToCue delegates to prepareGroupReaction, which combines AutoMovieMotionHumanGesture.prepareStroke, declareHumanTargetFrame and GROUP_REACTION/GROUP_REACTION_GESTURES data into declarations without computing the glance or body pose.
