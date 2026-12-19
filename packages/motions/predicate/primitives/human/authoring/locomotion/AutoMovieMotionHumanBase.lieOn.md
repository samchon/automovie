# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.lieOn

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares lying on a raised prop from its edge or sitting up there as a lieOn operation carrying the authored prop, surface, edge, position, direction and instants for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It wraps the caller's props in the literal lieOn declaration and invokes no helper; support placement and posture change are compiler work.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.lieOn declares: It declares lying on a raised prop from its edge or sitting up there as a lieOn operation carrying the authored prop, surface, edge, position, direction and instants for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("lieOn lies on a bed's surface from its edge and rises again") exercises AutoMovieMotionHumanBase.lieOn through the public lieOnSurface template on a bed: lying down in supine and lateral positions ends lying, and rising from the edge seat ends seated.
