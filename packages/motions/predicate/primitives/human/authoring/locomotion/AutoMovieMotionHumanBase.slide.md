# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.slide

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares sliding on a body part until friction stops the body as a glide operation whose body-on contact carries the authored part, window, initial velocity and friction coefficient for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function wraps the authored slide props in a body contact record and passes it to the local glide declaration builder; it computes no velocities, friction or stopping distance, and the compiler resolves the slide.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.slide declares: It declares sliding on a body part until friction stops the body as a glide operation whose body-on contact carries the authored part, window, initial velocity and friction coefficient for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("slide glides on the soles until friction stops the body") exercises AutoMovieMotionHumanBase.slide through AutoMovieMotionCompiler.human with its soles bearing, authored velocity and friction, expecting the root to travel forward with deterministic continuous in-range motion until the friction stop; the compiler currently refuses it at on.type because the glide inputs do not fit its path or clock.
