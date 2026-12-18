# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.getUp

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares rising from the floor to standing through ordered stances as a support operation with stage-indexed contacts, posture keys and an ending standing state for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls declareFloorRise, which builds only literal support contacts and keys from the authored route and lead, reading FLOOR_RISE_BEARINGS, GET_UP_POSES, PUSH and getUpHalfKneelingPose data; no rise pose, timing or contact position is solved there, and the compiler computes the rising motion.
