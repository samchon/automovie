# src/templates/vehicles/AutoMovieArchetypeServiceJack.ts#AutoMovieArchetypeServiceJack.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/transport/part-templates/wheel-service/declareServiceJackPart.ts`, which names crank, rack, guide, saddle and grip parts with turn-driven lift coupling. The public file imports only `@automovie/interface`, public primitives/templates and the same `src/internal/templates/transport` helper library; every helper composes only shared interface declarations, public primitives and public templates. Authored parameters, coordinates, colors, drawings and slot options pass unchanged; symbolic expressions use public measure/draw/frame constructors, and all geometry, placement, fit, mass, motion, drape and clearance evaluation belongs to the compiler, geometry, physics and kinematics owners. Written case `src/templates/vehicles/AutoMovieArchetypeServiceJack.test.ts#service jack lifts its mount with the crank and refuses travel beyond its range` checks this declaration and is not executed here.

- satisfied: true