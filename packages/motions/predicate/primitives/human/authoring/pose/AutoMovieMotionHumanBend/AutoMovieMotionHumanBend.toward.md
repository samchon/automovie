# src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.toward

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanReachPole declaration { type: "pole", target } that tells the Motion compiler which frame the elbow or knee bends toward.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanBend.toward copies its frame target into the literal pole declaration and calls no helper; the Motion compiler resolves the bend direction.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"toward bends the right elbow toward the authored pole frame while keeping the palm on its goal"` in `packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.test.ts` plays `AutoMovieMotionHumanBend.toward` through `AutoMovieCompiler.motion.prepare`. It currently fails with `motion.fit` `kind: "range"` (`rightLowerArm.twist = 52.62 deg` at `t = 1.5 s`).
