# src/templates/animals/AutoMovieArchetypeHorse.ts#AutoMovieArchetypeHorse.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/equid-breeds/declareHorsePart.ts#declareHorsePart` with `params`. The helper defaults its reference to the species measurements. `declareHorsePart` passes `params` and `reference` unchanged to `AutoMovieArchetypeEquid.part` without local anatomy, tack, fit, mass or placement calculations. The Compiler, Geometry and Kinematics owners evaluate the resulting equid declaration and findings.

- satisfied: true
