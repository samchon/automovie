# src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.locomote

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares travel in a chosen mode over a path, in place or through a medium as a stepLocomote operation carrying the authored mode, path, pace, facing, terrain, medium and window for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function directly wraps the supplied props in the literal stepLocomote record and reaches no private helper or body calculation; the compiler plans the locomotion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanStep.locomote declares: It declares travel in a chosen mode over a path, in place or through a medium as a stepLocomote operation carrying the authored mode, path, pace, facing, terrain, medium and window for the Motion compiler. The public SDK tests packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.test.ts ("AutoMovieMotionHumanStep declarations", "locomote walks and backpedals a path", "locomote travels in its hop, skip, gallop and prone modes") compile AutoMovieMotionHumanStep.locomote for walk, backpedal and each declared travel mode, check the path arrival and end standing, and verify shared verdicts and determinism; the public feature cases locomotion-travel-walk, locomotion-travel-run, locomotion-travel-backpedal, locomotion-navigate and locomotion-turn-in-place exercise the walk and run paths and bounds.
