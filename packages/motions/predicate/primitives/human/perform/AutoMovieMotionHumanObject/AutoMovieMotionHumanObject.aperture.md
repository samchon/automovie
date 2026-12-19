# src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.aperture

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It references an opening of a staged object as an aperture target for body clearance; the Motion compiler resolves the aperture affordance and fits the body through it.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `{ type: "aperture", entity: subject, id }` declaration.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanObject.aperture` keeps its promise: Motion primitive. It references an opening of a staged object as an aperture target for body clearance; the Motion compiler resolves the aperture affordance and fits the body through it. The SDK test coverage in `packages/motions/src/executable/cases/feature/carrierFeatures.ts` (carrier-car-get-in) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
