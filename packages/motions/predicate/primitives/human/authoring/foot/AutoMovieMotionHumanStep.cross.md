# src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.cross

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares one foot stepping behind and across the other as footwork, with a full weight shift to the opposite foot and a crossing sole target behind its heel, for the Motion compiler to solve.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls AutoMovieMotionHumanBase.footwork with literal weight and crossing footfall declarations, choosing the sign of the authored by distance and the opposite side from the stepping side; no inverse kinematics or contact solve is performed here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"cross steps the chosen foot behind and across the standing foot on both sides"` in `packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.test.ts` plays `AutoMovieMotionHumanStep.cross` through `AutoMovieCompiler.motion.prepare`. The test currently fails with `motion.footwork` `kind: "service"` (`path: "$.props.lift"`, `"Missing explicit lift or sourced step.clearance."`).
