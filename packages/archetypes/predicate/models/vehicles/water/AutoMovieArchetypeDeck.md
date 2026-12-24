# src/models/vehicles/water/AutoMovieArchetypeDeck.ts#AutoMovieArchetypeDeck.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A stretch of steel deck offers its plate to walk on and a tubular toprail along each side to hold. It stands alone, with no hull, camber or gate, and has no joints.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

One stanchion and one lower rail per side are declared with their greatest spacing, and the compiler counts how many stand. Every size is the author's, and the guardrail's are held to the standard's limits unless it is a specimen's.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Cases build stretches of 4 m and 3 m, a low guardrail of an author's own and the same one held to the standard. The unit test puts the toprail's top at 1 m, keeps the walking surface between the stanchions, and reports a deck of no length or one narrower than its two stanchions. In `deckCases.ts` and `structureModels.test.ts` these have not run since the source changed; a run in CI repairs it.

- satisfied: false
