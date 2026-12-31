# src/templates/vehicles/AutoMovieArchetypeWheelchair.ts#AutoMovieArchetypeWheelchair.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/transport/part-templates/land/declareWheelchairPart.ts`, which names frame, upholstery, rear wheels, handrims, casters, footplates, armrests, locks and options. The public file imports only `@automovie/interface`, public primitives/templates and the same `src/internal/templates/transport` helper library; every helper composes only shared interface declarations, public primitives and public templates. Authored parameters, coordinates, colors, drawings and slot options pass unchanged; symbolic expressions use public measure/draw/frame constructors, and all geometry, placement, fit, mass, motion, drape and clearance evaluation belongs to the compiler, geometry, physics and kinematics owners. Written case `src/templates/vehicles/AutoMovieArchetypeWheelchair.test.ts#wheelchair stands on its rear wheels and casters with optional handrims` checks this declaration and is not executed here.

- satisfied: true