# src/models/animals/equine/AutoMovieArchetypeGroomingBrush.ts#AutoMovieArchetypeGroomingBrush.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A bristle block and a wooden back are two connected boxes with a grip on top and a face below. Two makers' brushes are options of one choice, so a fixed size narrows the makers and a seed draws a complete one. A specimen takes the author's own three sizes instead.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The boxes read their sizes from the resolved dimensions. Mass and the back's thickness are required because the makers do not publish them.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `animalAndAircraftModels.test.ts` draws 40 seeds and finds only whole maker rows, reports a length of one maker with a width of the other, and measures the bristles on the floor, the back above them and both sites' directions. The test of the author's own brush is written and has not run. Repair: run it in CI.

- satisfied: false
