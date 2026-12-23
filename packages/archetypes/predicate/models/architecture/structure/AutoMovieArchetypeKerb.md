# src/models/architecture/structure/AutoMovieArchetypeKerb.ts#AutoMovieArchetypeKerb.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A road kerb and a free step are both one concrete box with its back at the origin, a top to stand on and an edge at the front of that top. The step's length and mass must come from the author, for no unit was read for them.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The box hangs from the stated height, so a kerb's body reaches below the road by whatever its unit's height leaves over. That depth is never computed.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The kerb case finds the edge at the front of the top. A street test stands both kinds with their backs at the origin and reads the top and front edge of the HB2 unit.

- satisfied: true
