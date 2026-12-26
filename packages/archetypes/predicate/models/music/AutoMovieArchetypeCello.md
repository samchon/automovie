# src/models/music/AutoMovieArchetypeCello.ts#AutoMovieArchetypeCello.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `kind`, `build` and `colors`. Setting `detail` to `"high"` rounds the cello neck and shapes the scroll, or turns the button of the bow's adjusting screw. Omit it or use `"low"` for the original surfaces.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The neck sections in `carveInstrument` refer to the fingerboard and rear corners of the existing neck. The bow button uses the screw tube's radius and length, so turning the screw moves its drawing with the same joint.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/models/music/AutoMovieArchetypeCello.test.ts` compares both modes on two cellos and two bows. It checks the neck span and peg motion, the screw's length and radius and the posed solids through both limits of its turn. The family cases also cover the original declarations in `src/executable/cases/celloCases.ts` and `src/executable/cases/instrumentColors.test.ts`.

- satisfied: true
