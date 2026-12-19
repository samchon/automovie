# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.slide

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares sliding on a body part until friction stops the body as a glide operation whose body-on contact carries the authored part, window, initial velocity and friction coefficient for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function wraps the authored slide props in a body contact record and passes it to the local glide declaration builder; it computes no velocities, friction or stopping distance, and the compiler resolves the slide.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.slide declares: It declares sliding on a body part until friction stops the body as a glide operation whose body-on contact carries the authored part, window, initial velocity and friction coefficient for the Motion compiler. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.
