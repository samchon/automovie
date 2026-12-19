# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.meet

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares both hands meeting at one site with the chosen surfaces and instants; the Motion compiler solves the two arms and checks their mutual contact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `src/internal/reach/declareHumanReachMeet.ts#declareHumanReachMeet`, which only builds the `reachBoth` declaration from the site, contact kind and instants; the fixed inward offset target is literal frame data, so no calculation is hidden in the helper.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanReach.meet brings both hands to one site with the chosen surfaces against each other. The case `reach-meet-palms` of `packages/motions/src/executable/cases/feature/reachArmFeatures.ts` checks this. It is played by the public SDK feature suite `packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts` on the `m-average` body after a stand. It requires three things:

- the two palms lie flat on each other at `hold`, its contact instant;
- the right palm lies within 1 cm of the site before the chest;
- the play keeps the bounds every motion keeps.

The case fails until #5404 is resolved, because the right forearm passes through the hips during the play.
