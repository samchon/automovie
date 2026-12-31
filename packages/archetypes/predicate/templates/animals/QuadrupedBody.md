# src/templates/animals/AutoMovieArchetypeQuadrupedBody.ts#AutoMovieArchetypeQuadrupedBody.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/fauna/animal-parts/declareAnyQuadrupedPart.ts`, which names generic four-legged body proportions, bones, joints, material and foot material. The public file imports only `@automovie/interface`, public primitives/templates and the same `src/internal/templates/fauna` helper library; every helper composes only shared interface declarations, public primitives and public templates. Authored parameters, coordinates, colors, drawings and slot options pass unchanged; symbolic expressions use public measure/draw/frame constructors, and all geometry, placement, fit, mass, motion, drape and clearance evaluation belongs to the compiler, geometry, physics and kinematics owners. Written case `src/templates/animals/AutoMovieArchetypeQuadrupedBody.test.ts#a bare body's shoulder spacing and muzzle follow its own proportions` checks this declaration and is not executed here.

- satisfied: true