# src/templates/animals/AutoMovieArchetypeInsect.ts#AutoMovieArchetypeInsect.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/fauna/animal-parts/declareInsectPart.ts`, which names thorax, head, abdomen, walking leg pairs, wing pairs and symmetry. The public file imports only `@automovie/interface`, public primitives/templates and the same `src/internal/templates/fauna` helper library; every helper composes only shared interface declarations, public primitives and public templates. Authored parameters, coordinates, colors, drawings and slot options pass unchanged; symbolic expressions use public measure/draw/frame constructors, and all geometry, placement, fit, mass, motion, drape and clearance evaluation belongs to the compiler, geometry, physics and kinematics owners. Written case `src/templates/animals/AutoMovieArchetypeInsect.test.ts#Insect selects detailed surfaces without changing physical parts` checks this declaration and is not executed here.

- satisfied: true