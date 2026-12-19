# src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.ts#AutoMovieMotionHumanGuard.take

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns the footwork, pose and trunk-turn operand declarations for taking a fighting stance; the compiler solves feet, posture and contacts.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Delegates to declareGuardStance, which only builds proportional footfall targets, pose angles and trunk turn records from authored stance ranges.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanGuard.take` keeps its promise: Returns the footwork, pose and trunk-turn operand declarations for taking a fighting stance; the compiler solves feet, posture and contacts. No dedicated valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
