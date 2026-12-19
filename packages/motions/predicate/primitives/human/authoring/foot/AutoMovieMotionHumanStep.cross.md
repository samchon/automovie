# src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.cross

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares one foot stepping behind and across the other as footwork, with a full weight shift to the opposite foot and a crossing sole target behind its heel, for the Motion compiler to solve.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls AutoMovieMotionHumanBase.footwork with literal weight and crossing footfall declarations, choosing the sign of the authored by distance and the opposite side from the stepping side; no inverse kinematics or contact solve is performed here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanStep.cross declares: It declares one foot stepping behind and across the other as footwork, with a full weight shift to the opposite foot and a crossing sole target behind its heel, for the Motion compiler to solve. The public SDK test packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.test.ts ("AutoMovieMotionHumanStep declarations", "cross steps one foot behind and across the other with a full weight shift") compiles left and right crosses through AutoMovieMotionHumanStep.cross, checks the stepping sole reaches its proportional crossing target behind the other sole's heading line, the weight-shift contacts, and the shared verdicts and determinism.
