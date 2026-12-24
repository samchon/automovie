# src/models/animals/equine/AutoMovieArchetypeFoal.ts#AutoMovieArchetypeFoal.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A foal is an equid with one more dimension, its age in days, limited from birth to weaning. The author states the sizes, the weight and the proportions measured on the foal, or an age alone. An age alone takes the height, girth and bare weight of the published row of that age, and the compiler reports an age that has no row. The shared equid body still says which way each leg folds as it swings, and its straps do not bend with the moving foal. Repair: a gait that folds a leg by its joints' limits, and a strap that bends on a moving body.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The age selects a published row and nothing is computed from it. No growth curve gives a height or a weight between two rows, and no mature proportions are scaled down. The tack is laid by the shared equid path from the author's fittings.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `foal.test.ts` compiles four published ages with their own sizes and weights. It builds each published age from the age alone and reports an age between them. It builds the same body for one specimen at both age limits, and reports an age one day outside either. The check by age alone has not run yet. Repair: run it in CI.

- satisfied: false
