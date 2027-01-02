# src/templates/animals/AutoMovieArchetypePony.ts#AutoMovieArchetypePony.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/equid-breeds/declarePonyPart.ts#declarePonyPart` with `params`. The helper defaults its reference to the species measurements. `declarePonyPart` passes `params` and `reference` unchanged to `AutoMovieArchetypeEquid.part` without local proportions, tack, fit, mass or placement evaluation. The Compiler, Geometry and Kinematics owners evaluate the resulting equid declaration and findings.

- satisfied: true
