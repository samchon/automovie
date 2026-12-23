# src/models/props/equipment/AutoMovieArchetypeWearable.ts#AutoMovieArchetypeWearable.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

This entry owns only the table from kind to producer: watch, hat, spectacles or helmet. What is worn, and every part of it, is declared there.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

One lookup and one call, with the caller's parameters and seed handed over unchanged.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Every kind equals the model of its own family for the same seed, and a dimension at twice its largest value is refused here as it is there.

- satisfied: true
