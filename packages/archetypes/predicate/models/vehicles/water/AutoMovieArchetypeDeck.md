# src/models/vehicles/water/AutoMovieArchetypeDeck.ts#AutoMovieArchetypeDeck.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A stretch of steel deck offers its plate to walk on and a tubular toprail along each side to hold. It stands alone, with no hull, camber or gate, and has no joints.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

One stanchion and one lower rail per side are declared with the largest spacing the guardrail standard allows, and the compiler counts how many stand. Length, beam and plate are the author's.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Two named cases build stretches of 4 m and 3 m. The unit test puts the toprail's top at 1 m, keeps the walking surface between the stanchions, and reports a deck of no length or one narrower than its two stanchions. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false
