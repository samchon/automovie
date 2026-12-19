# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.lieOn

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares lying on a raised prop from its edge or sitting up there as a lieOn operation carrying the authored prop, surface, edge, position, direction and instants for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It wraps the caller's props in the literal lieOn declaration and invokes no helper; support placement and posture change are compiler work.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.lieOn declares: It declares lying on a raised prop from its edge or sitting up there as a lieOn operation carrying the authored prop, surface, edge, position, direction and instants for the Motion compiler. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.
