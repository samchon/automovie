# src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.entryContact

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a support contact for a foot at the entry, naming the side and optional ball bearing point as a support effector that the Motion compiler resolves for the entered stance.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body builds only the literal support contact record with the foot effector and returns it; it calls no helper and reads no body, placement or pose state.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFoot.entryContact declares: It declares a support contact for a foot at the entry, naming the side and optional ball bearing point as a support effector that the Motion compiler resolves for the entered stance. The public SDK test packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.test.ts ("AutoMovieMotionHumanFoot declarations", "entryContact names a foot and bearing point for a support") compiles AutoMovieMotionHumanBase.support with AutoMovieMotionHumanFoot.entryContact contacts and checks the left ball and right whole-foot support sockets, the shared verdicts and determinism, and the public feature case gymnastics-handstand reaches the same contacts through its handstand transitions.
