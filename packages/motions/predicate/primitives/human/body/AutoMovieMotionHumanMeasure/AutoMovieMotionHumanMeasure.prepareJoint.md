# src/primitives/human/body/AutoMovieMotionHumanMeasure.ts#AutoMovieMotionHumanMeasure.prepareJoint

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares the rest-position reader of the hips or named joint through src/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile for the joint query on the body's rest source.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanMeasure.prepareJoint calls AutoMovieMotionBodyCompiler.compile with the joint bone argument and returns its reader; posture rotation and rest placement are computed by the compiler service.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanMeasure.prepareJoint declares: Prepares the rest-position reader of the hips or named joint through AutoMovieMotionBodyCompiler.compile for the joint query on the body's rest source. The public SDK test packages/motions/src/primitives/human/body/AutoMovieMotionHumanMeasure.test.ts ("prepareJoint places the hips and a named joint from the root and attitude alone") calls prepareJoint for hips and head on a fixture body, checks each result equals the posture root plus the rotated rest offset at a placed and rotated posture, and checks authored joint angles leave the result unchanged.
