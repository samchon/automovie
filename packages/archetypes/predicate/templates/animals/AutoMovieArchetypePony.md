# src/templates/animals/AutoMovieArchetypePony.ts#AutoMovieArchetypePony.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/equid/animal-parts/declarePonyPart.ts#declarePonyPart` with `params` and the namespace's `REFERENCE`. `declarePonyPart` passes `params` and `reference` unchanged to `AutoMovieArchetypeEquid.part` without local proportions, tack, fit, mass or placement evaluation. The Compiler, Geometry and Kinematics owners evaluate the resulting equid declaration and findings.

- satisfied: true
