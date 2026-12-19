# src/templates/carrier/AutoMovieMotionHumanAnimalLeading.ts#AutoMovieMotionHumanAnimalLeading.leadAnimal

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the arm overlay and grip on the animal's live lead site over the approach, hold and let-go clock; the compiler plans the arm and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds literal phase lengths with the hold as duration minus twice transition and a handleGrip declaration, reading no animal pose at build time.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanAnimalLeading.leadAnimal: Composes the arm overlay and grip on the animal's live lead site over the approach, hold and let-go clock; the compiler plans the arm and contact. The concrete case `lead-animal-hold-right-2s` in `packages/motions/src/executable/cases/feature/leadFeatures.ts` exercises `AutoMovieMotionHumanAnimalLeading.leadAnimal` through the public motion composition.
