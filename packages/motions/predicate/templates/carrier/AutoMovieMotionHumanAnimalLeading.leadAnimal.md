# src/templates/carrier/AutoMovieMotionHumanAnimalLeading.ts#AutoMovieMotionHumanAnimalLeading.leadAnimal

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the arm overlay and grip on the animal's live lead site over the approach, hold and let-go clock; the compiler plans the arm and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds literal phase lengths with the hold as duration minus twice transition and a handleGrip declaration, reading no animal pose at build time.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanAnimalLeading.leadAnimal` composes the arm overlay and non-carrying grip on the animal's live lead site over the approach, hold and let-go clock, and the compiler plans the arm and contact. The SDK cases `lead-animal-hold-right-2s`, `lead-animal-hold-right-3s`, `lead-animal-hold-left-2s` and `lead-animal-without-the-lead` in `packages/motions/src/executable/cases/feature/leadFeatures.ts` exercise the authored hold durations, the hand's lead site meeting and grip through the hold, its release, the missing-lead refusal on `affordance`, and the shared motion bounds of joint limits, clearance, continuity and determinism.
