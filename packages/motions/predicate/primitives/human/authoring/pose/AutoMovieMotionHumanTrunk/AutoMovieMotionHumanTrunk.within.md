# src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.within

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares the least forward trunk hinge keeping the act's goals within reach through src/internal/motion-compiler/reach/trunk/prepareTrunkWithinReach.ts#prepareTrunkWithinReach; the Motion compiler computes the lean.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanTrunk.within delegates directly to the Motion compiler's prepareTrunkWithinReach service and returns its prepared part or refusal.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanTrunk.within declares: Prepares a trunk lean only as far as needed to keep authored hand goals in reach over the given times, refusing unsupported effectors. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.test.ts ("within leans just enough to keep a hand goal in reach and refuses an unsupported effector") prepares a right-hand palm goal just beyond reach, evaluates bones and checks the head leans forward while the root recovers, checks repeated tracks match, and checks a foot effector refuses at parameter leans[0].goal.effector.
