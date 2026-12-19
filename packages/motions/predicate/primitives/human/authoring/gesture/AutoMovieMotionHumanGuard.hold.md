# src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.ts#AutoMovieMotionHumanGuard.hold

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns one or both arm reach operands holding gloves at the guard; the compiler fits the reach and elbow placement.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Delegates to declareGuardHold, which assembles proportional glove targets and elbow pole targets from authored shares without inverse kinematics.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanGuard.hold declares: Returns one or both arm reach operands holding gloves at the guard, with carriage set by the guard style. The public SDK test packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.test.ts ("hold guards both hands or the chosen hand and changes carriage with the guard style") calls hold for both hands, one lead or rear hand and boxing or kickboxing styles, checks both hands return a stance-sided pair of reach-both operations with left and right sides, checks a chosen hand returns a single reach-arm operation on the resolved side, checks boxing and kickboxing stage declarations differ, and checks repeated calls match.
