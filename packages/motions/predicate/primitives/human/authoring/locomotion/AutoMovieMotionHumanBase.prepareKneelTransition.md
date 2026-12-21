# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareKneelTransition

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns a kneel transition with a rise on one clock by pairing the kneelDown support declaration with phases reaching knee contact, settled and optional knee-off cues for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The caller supplies the knee, posture and phase durations. A rise repeats the transfer durations in reverse order and releases the hands before the first knee lifts.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"seating, kneeling, rising, support and floor-transition builders declare valid operations"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts` calls `AutoMovieMotionHumanBase.prepareKneelTransition`, checks the emitted declaration, and admits it through `AutoMovieCompiler.motion.program`.
