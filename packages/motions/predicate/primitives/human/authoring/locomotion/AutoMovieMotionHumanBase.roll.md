# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.roll

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a forward or backward roll over the back from standing back to standing as a transverse tumble operation with authored instants, signed turn and tucked posture for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function forwards the instants, a sign chosen from the authored direction and the literal STOOD_POSTURE with cited HUMAN_ROLL_TUCK joint data to the local tumble constructor; it computes no trajectory or contact and the compiler resolves the roll.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.roll declares: It declares a forward or backward roll over the back from standing back to standing as a transverse tumble operation with authored instants, signed turn and tucked posture for the Motion compiler. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.
