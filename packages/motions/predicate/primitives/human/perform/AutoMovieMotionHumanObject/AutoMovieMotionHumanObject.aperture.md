# src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.aperture

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It references an opening of a staged object as an aperture target for body clearance; the Motion compiler resolves the aperture affordance and fits the body through it.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `{ type: "aperture", entity: subject, id }` declaration.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanObject.aperture: Motion primitive. It references an opening of a staged object as an aperture target for body clearance; the Motion compiler resolves the aperture affordance and fits the body through it. The concrete case `carrier-car-get-in` in `packages/motions/src/executable/cases/feature/carrierFeatures.ts` exercises `AutoMovieMotionHumanObject.aperture` through the public motion composition.
