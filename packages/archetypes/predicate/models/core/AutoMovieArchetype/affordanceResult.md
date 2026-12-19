# src/models/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.affordanceResult

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetype.affordanceResult` admits a declared contact or returns refusal findings that name the available contacts; `AutoMovieArchetype.test.ts`'s contact-resolution test checks both successes and the refusal for the door's missing id.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Returns the compiled archetype's authored affordance or the refusal listing the ids it declares.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helpers `archetypeAffordance` and `refuseArchetypeAffordance` only find an existing affordance and format the refusal; they compute no result.
