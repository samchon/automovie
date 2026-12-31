# src/templates/vehicles/AutoMovieArchetypeSpacecraft.ts#AutoMovieArchetypeSpacecraft.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/transport/part-templates/air/declareSpacecraftPart.ts`, which names hull, hatch, cabin, walkway, rails, seat, console, controls and optional engine bells. The public file imports only `@automovie/interface`, public primitives/templates and the same `src/internal/templates/transport` helper library; every helper composes only shared interface declarations, public primitives and public templates. Authored parameters, coordinates, colors, drawings and slot options pass unchanged; symbolic expressions use public measure/draw/frame constructors, and all geometry, placement, fit, mass, motion, drape and clearance evaluation belongs to the compiler, geometry, physics and kinematics owners. Written case `src/templates/vehicles/AutoMovieArchetypeSpacecraft.test.ts#spacecraft exposes its cabin controls and swings its boarding hatch` checks this declaration and is not executed here.

- satisfied: true