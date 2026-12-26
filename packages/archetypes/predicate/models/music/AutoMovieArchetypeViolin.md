# src/models/music/AutoMovieArchetypeViolin.ts#AutoMovieArchetypeViolin.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `mass`, `handed`, `scroll`, `size`, `build` and `colors`. Setting `detail` to `"high"` rounds the neck and shapes the scroll around its eyes. Omit it or use `"low"` for the original surfaces.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The selected violin size supplies the section heights of the neck. `carveInstrument` passes those heights and the scroll's two end planes to the compiler with the original string and peg declarations.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/models/music/AutoMovieArchetypeViolin.test.ts` compares both modes at the same seed, checks neck length and peg motion at two violin sizes and verifies the closed meshes and posed solids. The family cases also cover the original declarations in `src/executable/cases/instrumentCases.ts`, `src/internal/instrument-construction/drawInstrument.test.ts`, `src/executable/cases/instrumentColors.test.ts`.

- satisfied: true
