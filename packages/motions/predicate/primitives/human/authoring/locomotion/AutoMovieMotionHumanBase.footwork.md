# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.footwork

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares stepping onto authored footfalls with hip depths and weight shifts as a footwork operation carrying the path, sink, lift and support surface for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function directly returns the literal footwork declaration with the caller props and calls no helper; the compiler plans the footfalls and body shifts.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"pattern lays a lead footfall for Base.footwork that lifts according to clearance while keeping the trail foot planted"` in `packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.test.ts` plays `AutoMovieMotionHumanBase.footwork` through `AutoMovieCompiler.motion.prepare`, verifying lead foot clearance and a planted trail foot.
