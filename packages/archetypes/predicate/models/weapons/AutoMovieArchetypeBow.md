# src/models/weapons/AutoMovieArchetypeBow.ts#AutoMovieArchetypeBow.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A braced longbow, recurve or horse bow stands on its lower tip, and a crossbow lies on its stock with a cranequin whose arm and grip are drawn. Limbs are straight bars on hinges in `declareHandBow.ts` and `declareCrossbow.ts`, so no limb curves, and the crossbow's trigger holds no string. A rod that bends under a drawn string and a joint that holds another repair the two.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Limb hinges are declared to follow the drawn string and the compiler solves the turn that keeps each half of it at its length. Read bows, brace ranges and draw weights are data, `sizes: "specimen"` takes the author's own, and the riser, draw length, string and every place along a crossbow's stock are inputs with defaults.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A named longbow case checks that it stands on its tip and weighs its mass dimension. A reader test turns the crossbow's crank through four fractions of its travel and finds both string halves still at their rest length. The cases of an author's own horse bow and crossbow have not run.

- satisfied: false
