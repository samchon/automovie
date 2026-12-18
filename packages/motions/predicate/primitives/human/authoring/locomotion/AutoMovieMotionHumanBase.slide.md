# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.slide

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares sliding on a body part until friction stops the body as a glide operation whose body-on contact carries the authored part, window, initial velocity and friction coefficient for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function wraps the authored slide props in a body contact record and passes it to the local glide declaration builder; it computes no velocities, friction or stopping distance, and the compiler resolves the slide.
