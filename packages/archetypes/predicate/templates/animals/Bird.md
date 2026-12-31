# src/templates/animals/AutoMovieArchetypeBird.ts#AutoMovieArchetypeBird.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/fauna/animal-parts/declareBirdPart.ts`, which names trunk, head, bill, tail, articulated wings and legs with mirror symmetry. The public file imports only `@automovie/interface`, public primitives/templates and the same `src/internal/templates/fauna` helper library; every helper composes only shared interface declarations, public primitives and public templates. Authored parameters, coordinates, colors, drawings and slot options pass unchanged; symbolic expressions use public measure/draw/frame constructors, and all geometry, placement, fit, mass, motion, drape and clearance evaluation belongs to the compiler, geometry, physics and kinematics owners. Written case `src/templates/animals/AutoMovieArchetypeBird.test.ts#bird retains mirrored wings, a forward bill and its authored mass` checks this declaration and is not executed here.

- satisfied: true