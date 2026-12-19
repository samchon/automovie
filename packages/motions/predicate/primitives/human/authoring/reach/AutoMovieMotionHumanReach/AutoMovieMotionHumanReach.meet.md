# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.meet

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares both hands meeting at one site with the chosen surfaces and instants; the Motion compiler solves the two arms and checks their mutual contact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `src/internal/reach/declareHumanReachMeet.ts#declareHumanReachMeet`, which only builds the `reachBoth` declaration from the site, contact kind and instants; the fixed inward offset target is literal frame data, so no calculation is hidden in the helper.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanReach.meet: Motion primitive. It declares both hands meeting at one site with the chosen surfaces and instants; the Motion compiler solves the two arms and checks their mutual contact. The concrete case `reach-meet-palms` in `packages/motions/src/executable/cases/feature/reachArmFeatures.ts` exercises `AutoMovieMotionHumanReach.meet` through the public motion composition.
