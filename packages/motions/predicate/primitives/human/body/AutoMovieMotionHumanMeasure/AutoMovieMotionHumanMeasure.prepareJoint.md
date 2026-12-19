# src/primitives/human/body/AutoMovieMotionHumanMeasure.ts#AutoMovieMotionHumanMeasure.prepareJoint

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares the rest-position reader of the hips or named joint through src/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile for the joint query on the body's rest source.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanMeasure.prepareJoint calls AutoMovieMotionBodyCompiler.compile with the joint bone argument and returns its reader; posture rotation and rest placement are computed by the compiler service.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanMeasure.prepareJoint declares: Prepares the rest-position reader of the hips or named joint through src/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile for the joint query on the body's rest source. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
