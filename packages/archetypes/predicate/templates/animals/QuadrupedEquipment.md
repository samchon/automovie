# src/templates/animals/AutoMovieArchetypeQuadrupedEquipment.ts#AutoMovieArchetypeQuadrupedEquipment.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/fauna/animal-parts/declareQuadrupedEquipmentPart.ts`, which names yoke, pack frames, rails, pads and load hook sites. The public file imports only `@automovie/interface`, public primitives/templates and the same `src/internal/templates/fauna` helper library; every helper composes only shared interface declarations, public primitives and public templates. Authored parameters, coordinates, colors, drawings and slot options pass unchanged; symbolic expressions use public measure/draw/frame constructors, and all geometry, placement, fit, mass, motion, drape and clearance evaluation belongs to the compiler, geometry, physics and kinematics owners. Written case `src/templates/animals/AutoMovieArchetypeQuadrupedEquipment.test.ts#carries a yoke hitch and the loads on a connected pack frame` checks this declaration and is not executed here.

- satisfied: true