# src/templates/gym/AutoMovieArchetypeStilt.ts#AutoMovieArchetypeStilt.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/gym-apparatus/gym-parts/declareStiltPart.ts#declareStiltPart`, which builds the stilt through the owned helper set under `src/internal/templates/gym-apparatus/` using only `@automovie/interface`, public primitives and existing public templates. It maps authored measures, colors, material and mass into one `declareStandingBodies` assembly with the pole, platform, optional arched strap and optional brace/cuff declared as interface shapes, and publishes `foot`, `tip` and optional `calf` sites with fixed frame constants. No parameter is solved, clamped, rounded, repaired or sampled locally; dimensions and expressions pass into the emitted part declaration for the Geometry and Compiler owners to evaluate and report findings.

- satisfied: true
