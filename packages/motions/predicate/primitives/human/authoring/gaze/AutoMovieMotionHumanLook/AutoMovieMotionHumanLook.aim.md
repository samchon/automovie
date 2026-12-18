# src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.aim

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanPartAim declaration { type: "aim", props } for the caller's pointing interval, bone axis and target; the Motion compiler aims the chain.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanLook.aim builds only that literal operation object from its props and calls no helper, so no calculation or fit lies on its path; the Motion compiler computes the aiming motion.
