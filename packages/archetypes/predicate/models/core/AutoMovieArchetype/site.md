# src/models/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.site

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetype.site` returns a contact frame at coordinates over its extent and refuses coordinates outside 0 to 1; `modelReaders.test.ts` checks the Jersey barrier's top corners and `AutoMovieArchetype.test.ts` checks the door pull coordinates and negative-coordinate refusal.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Resolves the affordance through `siteResult` and delegates the contact-site frame to `AutoMovieCoreCompiledModel.site`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The method only unwraps the admission result; the site frame and coordinate validation are computed by the core model compiler.
