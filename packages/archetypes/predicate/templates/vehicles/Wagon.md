# src/templates/vehicles/AutoMovieArchetypeWagon.ts#AutoMovieArchetypeWagon.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/transport/part-templates/land/declareCartPart.ts`, which names four-wheeled cart plan composed as a wagon with bed, bolsters, drawbar and spoked wheels. The public file imports only `@automovie/interface`, public primitives/templates and the same `src/internal/templates/transport` helper library; every helper composes only shared interface declarations, public primitives and public templates. Authored parameters, coordinates, colors, drawings and slot options pass unchanged; symbolic expressions use public measure/draw/frame constructors, and all geometry, placement, fit, mass, motion, drape and clearance evaluation belongs to the compiler, geometry, physics and kinematics owners. Written case `src/templates/vehicles/AutoMovieArchetypeWagon.test.ts#wagon composes a four-wheeled bed, drawbar and four rolling wheels` checks this declaration and is not executed here.

- satisfied: true