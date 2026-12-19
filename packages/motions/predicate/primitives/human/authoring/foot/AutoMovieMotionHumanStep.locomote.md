# src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.locomote

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares travel in a chosen mode over a path, in place or through a medium as a stepLocomote operation carrying the authored mode, path, pace, facing, terrain, medium and window for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function directly wraps the supplied props in the literal stepLocomote record and reaches no private helper or body calculation; the compiler plans the locomotion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanStep.locomote declares: It declares travel in a chosen mode over a path, in place or through a medium as a stepLocomote operation carrying the authored mode, path, pace, facing, terrain, medium and window for the Motion compiler. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.
