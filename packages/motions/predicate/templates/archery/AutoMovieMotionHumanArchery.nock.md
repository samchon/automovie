# src/templates/archery/AutoMovieMotionHumanArchery.ts#AutoMovieMotionHumanArchery.nock

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes bow and arrow reaches, nock timing, custody transfer to the string and hand shape over the entered posture; the compiler solves both arms and string contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds literal proportional chest place distances, aim/default hold and release phases, arm goals and custody transfer records from authored fields, without reading bow geometry.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanArchery.nock: Composes bow and arrow reaches, nock timing, custody transfer to the string and hand shape over the entered posture; the compiler solves both arms and string contact. The feature case `archery-nock` in `packages/motions/src/executable/cases/feature/archeryFeatures.ts` has an archer stand, take a horse bow by its grip in the left hand, take a 0.78 m arrow with `quiverDraw` and `nock` it. It requires the arrow's `nock` site to meet the bow's `nock` site within the shared site tolerance at the nock's `release`, and `nocked` to come no later than `release`. It does not read the hand opening after `release`.
