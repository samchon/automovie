# src/models/animals/equine/AutoMovieArchetypePony.ts#AutoMovieArchetypePony.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A pony is declared as its own family over the shared equid body, with its measured height, girth and mass stated by the caller. The shared equid body still says which way each leg folds as it swings, and its straps do not bend with the moving pony. Repair: a gait that folds a leg by its joints' limits, and a strap that bends on a moving body.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Nothing is scaled down from a horse. The declaration holds the caller's body proportions and only forwards them; the shared equid path lays the tack from the author's fittings.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `AutoMovieArchetypePony.test.ts` keeps one pony's paired measures over five seeds, `equidBones.test.ts` compares its long bones with published small-pony indices, and a domestic animal case stands it on the ground.

- satisfied: true
