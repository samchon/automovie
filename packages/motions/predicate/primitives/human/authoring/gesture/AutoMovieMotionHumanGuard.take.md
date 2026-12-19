# src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.ts#AutoMovieMotionHumanGuard.take

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns the footwork, pose and trunk-turn operand declarations for taking a fighting stance; the compiler solves feet, posture and contacts.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Delegates to declareGuardStance, which only builds proportional footfall targets, pose angles and trunk turn records from authored stance ranges.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanGuard.take declares: Returns the feet, head and trunk operands taking and holding the fighting stance for the authored lead and facing. The public SDK test packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.test.ts ("take returns footwork, a chin tuck and a trunk turn in order for the authored lead and facing") calls take for right and left leads, checks three operands in order: a footwork step list moving left then right with proportional stance targets toward the authored facing, an add operation with neck angles, and a righting trunk turn whose yaw changes with the lead, and checks repeated calls match.
