# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.getUp

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares rising from the floor to standing through ordered stances as a support operation with stage-indexed contacts, posture keys and an ending standing state for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls declareFloorRise, which builds only literal support contacts and keys from the authored route and lead, reading FLOOR_RISE_BEARINGS, GET_UP_POSES, PUSH and getUpHalfKneelingPose data; no rise pose, timing or contact position is solved there, and the compiler computes the rising motion. The lead is required; the floor template passes the performer's dominant foot through AutoMovieMotionHumanDominance.foot when the author names none.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.getUp declares: It declares rising from the floor to standing through ordered stances as a support operation with stage-indexed contacts, posture keys and an ending standing state for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("getUp rises from lying through the route and ends standing") exercises AutoMovieMotionHumanBase.getUp through AutoMovieMotionCompiler.human from a served lying entry, walking the declared sit, squat and stood stages and expecting a standing end with the root raised; the compiler currently refuses the target contact, missing by 82.0 mm at 0.4 s.
