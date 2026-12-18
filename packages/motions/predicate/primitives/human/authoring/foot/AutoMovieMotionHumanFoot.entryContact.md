# src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.entryContact

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a support contact for a foot at the entry, naming the side and optional ball bearing point as a support effector that the Motion compiler resolves for the entered stance.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body builds only the literal support contact record with the foot effector and returns it; it calls no helper and reads no body, placement or pose state.
