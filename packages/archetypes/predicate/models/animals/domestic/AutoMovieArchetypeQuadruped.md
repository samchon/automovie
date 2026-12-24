# src/models/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function selects the family that `kind` names and returns that family's declaration. An unknown kind is returned as an unresolved choice among the nine names, so the fault and the offered alternatives come from the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

It holds no measure and does no arithmetic; the parameters and the seed go to the selected family as they came.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `AutoMovieArchetypeQuadruped.test.ts` asks that every kind equals what its own family builds from the same seed and that `zebra` is reported with the documented kinds as alternatives. `quadrupedKinds.test.ts` compiles all nine. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false
