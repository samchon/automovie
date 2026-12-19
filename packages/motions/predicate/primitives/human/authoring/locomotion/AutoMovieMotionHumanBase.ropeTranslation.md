# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.ropeTranslation

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a rigid vertical anchor's constant-velocity horizontal movement as an entity movement with a translation course carrying the authored frame and world velocity for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body only wraps the supplied frame and velocity props into the literal entity translation course and returns it; it calls no helper and computes no anchor position or course integration.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.ropeTranslation declares: It declares a rigid vertical anchor's constant-velocity horizontal movement as an entity movement with a translation course carrying the authored frame and world velocity for the Motion compiler. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
