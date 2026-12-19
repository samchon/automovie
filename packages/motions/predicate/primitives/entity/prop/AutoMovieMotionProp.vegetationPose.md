# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.vegetationPose

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement that bends one branch of a fixed plant on its own hinge in wind; the compiler computes hinge rotation and sway.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Wraps the authored link and branch into a single-branch list and forwards the scene to vegetationSiblingPose, computing no bend.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionProp.vegetationPose` keeps its promise: Returns an entity movement that bends one branch of a fixed plant on its own hinge in wind; the compiler computes hinge rotation and sway. The SDK test coverage in `packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.test.ts` (a wind leans the stock flower) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
