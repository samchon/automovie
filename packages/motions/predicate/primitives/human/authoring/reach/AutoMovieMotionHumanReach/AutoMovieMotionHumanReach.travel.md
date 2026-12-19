# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.travel

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns an `effector` length naming the limb, effector and target whose approach or transport the Motion compiler measures.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and simply spreads the provided limb, effector and target fields beside the literal `type: "effector"` tag.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanReach.travel names the limb and target whose approach times an aimed phase, so the phase lasts longer the farther the target lies from the hand. The public SDK test "travel times an aimed approach by the hand's distance to its goal, longer the farther the goal lies from the hand" in `packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.test.ts` checks this. On the `m-average` body, the right palm reaches a point where the arm nearly hangs, one ahead of the shoulder below it, and one ahead at its height. In each case the approach phase is timed by `travel` toward the same point. All three are admitted, and each motion ends later than the one with the nearer target.
