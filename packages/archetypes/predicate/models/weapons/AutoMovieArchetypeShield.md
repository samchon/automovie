# src/models/weapons/AutoMovieArchetypeShield.ts#AutoMovieArchetypeShield.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `kind`, `model`, `edge`, `form` and `colors`. Setting `detail` to `"high"` rounds the grip between its ends. Omit it or use `"low"` for the original surfaces.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

`declareShield` places each grip section along the declared grip length. It narrows the finger sides between the ends while preserving the bearing depth on local X and the original grip frame.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/models/weapons/AutoMovieArchetypeShield.test.ts` compares both modes at the same seed, checks the grip span on a buckler, a round shield and a strapped shield and verifies the closed meshes and posed solids. The family cases also cover the original declarations in `src/executable/cases/carriedCases.ts`, `src/executable/cases/stagePropColors.test.ts`.

- satisfied: true
