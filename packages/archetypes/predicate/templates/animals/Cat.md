# src/templates/animals/AutoMovieArchetypeCat.ts#AutoMovieArchetypeCat.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/fauna/animal-parts/declareCatPart.ts`, which names the adult cat cohort body, joints, bare mass, material and foot material. The public file imports only `@automovie/interface`, public primitives/templates and the same `src/internal/templates/fauna` helper library; every helper composes only shared interface declarations, public primitives and public templates. Authored parameters, coordinates, colors, drawings and slot options pass unchanged; symbolic expressions use public measure/draw/frame constructors, and all geometry, placement, fit, mass, motion, drape and clearance evaluation belongs to the compiler, geometry, physics and kinematics owners. Written case `src/templates/animals/AutoMovieArchetypeCat.test.ts#cat stands as a bare four-legged animal at its reference mass` checks this declaration and is not executed here.

- satisfied: true