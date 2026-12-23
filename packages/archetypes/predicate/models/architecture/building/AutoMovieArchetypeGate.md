# src/models/architecture/building/AutoMovieArchetypeGate.ts#AutoMovieArchetypeGate.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A turnstile is one cabinet with an arm across the lane and a speed gate two cabinets with a wing each. Both are declared shut, and neither states a joint, so nothing here claims that they open.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Each cabinet stands half the passage from the lane's middle and a wing is half the passage wide. The passage comes from one of the maker's lanes, named by the author or drawn by the seed.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The opening cases put the cabinet's inner face at half the passage and let the two wings meet mid-lane. `openingModels.test.ts` draws the published lane widths and requires a wing's thickness on the speed gate alone.

- satisfied: true
