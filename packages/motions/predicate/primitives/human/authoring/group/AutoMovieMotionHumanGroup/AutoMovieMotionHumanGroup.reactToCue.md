# src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.reactToCue

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares a group cue reaction through src/internal/group/prepareGroupReaction.ts#prepareGroupReaction, composing gesture operations and a lookAt declaration after a wait declared as the performer's simple reaction latency to the seen cue; the Motion compiler draws the latency and solves the reaction.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanGroup.reactToCue delegates to prepareGroupReaction, which combines AutoMovieMotionHumanGesture.prepareStroke, declareHumanTargetFrame and GROUP_REACTION/GROUP_REACTION_GESTURES data into declarations without computing the glance or body pose.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.test.ts` ("reactToCue waits each performer's own simple reaction time to the seen cue ...") compiles a startle toward a world point for two performers. It checks that the plan reports the mechanisms' seen-reaction band and no stand-in delay, that the same performer reacts at the same instant, and that another performer reacts at an instant of their own. The public SDK feature cases in packages/motions/src/executable/cases/feature/groupFeatures.ts ("group-react-to-cue", "score", "react") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
