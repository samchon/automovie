# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.meet

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares both hands meeting at one site with the chosen surfaces and instants; the Motion compiler solves the two arms and checks their mutual contact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `src/internal/reach/declareHumanReachMeet.ts#declareHumanReachMeet`, which only builds the `reachBoth` declaration from the site, contact kind and instants; the fixed inward offset target is literal frame data, so no calculation is hidden in the helper.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanReach.meet` keeps its promise: Motion primitive. It declares both hands meeting at one site with the chosen surfaces and instants; the Motion compiler solves the two arms and checks their mutual contact. The SDK test coverage in `packages/motions/src/executable/cases/feature/reachArmFeatures.ts` (reach-meet-palms) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
