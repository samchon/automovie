# src/templates/animals/AutoMovieArchetypeOx.ts#AutoMovieArchetypeOx.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/fauna/animal-parts/declareOxPart.ts`, which names ox profile, horns, ears, poll and hind sites, yoke, pack and lead fittings. The public file imports only `@automovie/interface`, public primitives/templates and the same `src/internal/templates/fauna` helper library; every helper composes only shared interface declarations, public primitives and public templates. Authored parameters, coordinates, colors, drawings and slot options pass unchanged; symbolic expressions use public measure/draw/frame constructors, and all geometry, placement, fit, mass, motion, drape and clearance evaluation belongs to the compiler, geometry, physics and kinematics owners. Written case `src/templates/animals/AutoMovieArchetypeOx.test.ts#ox publishes poll, horns and hind targets and omits horns when polled` checks this declaration and is not executed here.

- satisfied: true