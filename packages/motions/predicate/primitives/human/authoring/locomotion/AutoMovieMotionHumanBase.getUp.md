# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.getUp

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares rising from the floor to standing through ordered stances as a support operation with stage-indexed contacts, posture keys and an ending standing state for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Each named stage declares a set of bearing parts and an authored posture. The compiler joins successive contacts and resolves their positions.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Prior coverage before the SDK migration follows. The current implementation is unverified.

AutoMovieMotionHumanBase.getUp declares: It declares rising from the floor to standing through ordered stances as a support operation with stage-indexed contacts, posture keys and an ending standing state for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("getUp rises from lying through the route and ends standing") exercises AutoMovieMotionHumanBase.getUp through AutoMovieMotionCompiler.human from a served lying entry, walking the declared sit, squat and stood stages and expecting a standing end with the root raised; the compiler currently refuses the target contact, missing by 82.0 mm at 0.4 s.
