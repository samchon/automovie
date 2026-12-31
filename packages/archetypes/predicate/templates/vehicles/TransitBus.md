# src/templates/vehicles/AutoMovieArchetypeTransitBus.ts#AutoMovieArchetypeTransitBus.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/transport/part-templates/land/declareTransitBusPart.ts`, which names low-floor body, doorway leaves, seats, stanchions, steering, pedals, lamps and optional fittings. The public file imports only `@automovie/interface`, public primitives/templates and the same `src/internal/templates/transport` helper library; every helper composes only shared interface declarations, public primitives and public templates. Authored parameters, coordinates, colors, drawings and slot options pass unchanged; symbolic expressions use public measure/draw/frame constructors, and all geometry, placement, fit, mass, motion, drape and clearance evaluation belongs to the compiler, geometry, physics and kinematics owners. Written case `src/templates/vehicles/AutoMovieArchetypeTransitBus.test.ts#transit bus stands on four wheels with doorways, steering and optional fittings` checks this declaration and is not executed here.

- satisfied: true