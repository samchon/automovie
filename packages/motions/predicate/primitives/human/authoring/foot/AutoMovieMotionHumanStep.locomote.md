# src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.locomote

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares travel in a chosen mode over a path, in place or through a medium as a stepLocomote operation carrying the authored mode, path, pace, facing, terrain, medium and window for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function directly wraps the supplied props in the literal stepLocomote record and reaches no private helper or body calculation; the compiler plans the locomotion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"climb, climbing, prepareWalk, approach, follow, lunge, capture, shuffle, locomote, slip and board declare valid operations"` in `packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.test.ts` exercises `AutoMovieMotionHumanStep.locomote` via `prepareLocomote` and admits the emitted `stepLocomote` operation through `AutoMovieCompiler.motion.program`. Played walk, run, backpedal, navigate, and turn-in-place locomotion paths are exercised in `locomotionFeatures.ts`.
