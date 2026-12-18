# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.ride

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares following a moving site while resting on it as a ride operation carrying the authored site, resting contacts, lean and attitude shares, stride average and foot sites for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function returns the literal ride declaration with props unchanged and calls no helper; the compiler computes the carried follow motion and reactions to starts, stops and turns.
