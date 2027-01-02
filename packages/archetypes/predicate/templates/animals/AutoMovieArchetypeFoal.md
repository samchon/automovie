# src/templates/animals/AutoMovieArchetypeFoal.ts#AutoMovieArchetypeFoal.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/equid-breeds/declareFoalPart.ts#declareFoalPart` with `params`. The helper defaults its reference to the species measurements. `declareFoalPart` returns `AutoMovieArchetypeEquid.part(params, reference)` unchanged so authored foal parameters and reference sizes reach the equid declaration without local scaling, evaluation, repair or fallback. All foal anatomy, tack, mass, placement and findings are evaluated by the Compiler, Geometry and Kinematics owners through the composed equid template.

- satisfied: true
