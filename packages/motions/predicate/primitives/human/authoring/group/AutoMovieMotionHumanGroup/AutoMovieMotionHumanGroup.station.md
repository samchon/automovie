# src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.station

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the member station declaration or a parameter refusal from src/internal/group/groupStation.ts#groupStation for the named exploration formation; the Motion compiler places the member.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanGroup.station calls groupStation, which selects the group or supplied formation, refuses a missing one, and emits the slot and provisional dress range; it computes no formation geometry.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanGroup.station resolves one member's station or refuses a group with no formation. The public SDK test 'names a member's station or refuses a group with no formation' in packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.test.ts verifies the formation path refusal, slot, end, dressed bound range in metres and an overriding formation.
