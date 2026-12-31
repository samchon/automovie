# src/templates/animals/AutoMovieArchetypeDonkey.ts#AutoMovieArchetypeDonkey.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/fauna/animal-parts/declareEquidPart.ts`, which names equid proportions, ear length, tack and reference measurements. The public file imports only `@automovie/interface`, public primitives/templates and the same `src/internal/templates/fauna` helper library; every helper composes only shared interface declarations, public primitives and public templates. Authored parameters, coordinates, colors, drawings and slot options pass unchanged; symbolic expressions use public measure/draw/frame constructors, and all geometry, placement, fit, mass, motion, drape and clearance evaluation belongs to the compiler, geometry, physics and kinematics owners. Written case `src/templates/animals/AutoMovieArchetypeDonkey.test.ts#donkey stands at its reference size with a default ear length` checks this declaration and is not executed here.

- satisfied: true