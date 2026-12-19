# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.ride

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares following a moving site while resting on it as a ride operation carrying the authored site, resting contacts, lean and attitude shares, stride average and foot sites for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function returns the literal ride declaration with props unchanged and calls no helper; the compiler computes the carried follow motion and reactions to starts, stops and turns.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.ride declares: It declares following a moving site while resting on it as a ride operation carrying the authored site, resting contacts, lean and attitude shares, stride average and foot sites for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("ride carries a seated body with a moving support") verifies AutoMovieMotionHumanBase.ride through AutoMovieMotionCompiler.human: the seated body rides the moving seat site and its root translates with that support, while the compiled motion repeats deterministically with continuous in-range posture.
