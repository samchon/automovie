# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.ropeTranslation

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a rigid vertical anchor's constant-velocity horizontal movement as an entity movement with a translation course carrying the authored frame and world velocity for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body only wraps the supplied frame and velocity props into the literal entity translation course and returns it; it calls no helper and computes no anchor position or course integration.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.ropeTranslation declares: It declares a rigid vertical anchor's constant-velocity horizontal movement as an entity movement with a translation course carrying the authored frame and world velocity for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("ropeTranslation moves a prop at its constant horizontal velocity") exercises AutoMovieMotionHumanBase.ropeTranslation by assigning the returned entity movement to a rope prop in a public performance and expecting the prop's frame at 0, 1 and 2 s to equal its start frame plus velocity times time; the compiler currently refuses the performance because it has no service for constant translation yet.
