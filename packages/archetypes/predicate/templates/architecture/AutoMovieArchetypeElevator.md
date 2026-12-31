# src/templates/architecture/AutoMovieArchetypeElevator.ts#AutoMovieArchetypeElevator.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/AutoMovieArchetypeElevator/declareElevatorPart.ts#declareElevatorPart` and shares static tables from `src/internal/templates/AutoMovieArchetypeElevator/ELEVATOR_CONSTANTS.ts` (imported by `type` only for the public namespace, with zero runtime import cycle). The helper imports only `@automovie/interface` types, its sibling constants file, and public primitives `AutoMovieArchetypeContact`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeFinish`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeOutline`, `AutoMovieArchetypePart` (no legacy `models/`, `part-templates/`, `Math.*` or engine packages). It declares an `AutoMovieArchetypeDraw.draw` specification, slide joints, high-detail `AutoMovieArchetypeFinish` forms. Authored measures, symbolic expressions, colors, build overrides and invalid values pass unchanged into the part tree without local solving, fitting, tolerance, randomness or repair; `@automovie/geometry`, `@automovie/physics`, `@automovie/kinematics` and `@automovie/compiler` evaluate geometry, placement, mass, motion and findings.

- satisfied: true

# src/templates/architecture/AutoMovieArchetypeElevator.ts#AutoMovieArchetypeElevator.lift

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`lift` delegates once to `src/internal/templates/AutoMovieArchetypeElevator/declareElevatorLift.ts#declareElevatorLift`, which composes the car through `declareElevatorPart` (including paired `rear-door-left`/`rear-door-right` sliding leaves when `rear` is `true`), dedicated front and rear landing-door assemblies (`head`, `jamb-left`, `jamb-right`, `door-left`/`door-right`, and `entrance` aperture site), and a dedicated `callPlate` assembly with `call` button and `callHeight`. `entrances.front` pairs `["door-left", "door-right"]` on car and landing doors; when `rear` is `true`, `entrances.rear` pairs car `["rear-door-left", "rear-door-right"]` with mirrored landing order `["door-right", "door-left"]` so paired leaves move to the same side of the shaft. No stop, door travel, fit or clearance is evaluated or repaired in the template; the environment and compiler owners evaluate the resulting car and opening fills.

- satisfied: true
