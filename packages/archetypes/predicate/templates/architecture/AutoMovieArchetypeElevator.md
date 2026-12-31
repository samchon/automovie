# src/templates/architecture/AutoMovieArchetypeElevator.ts#AutoMovieArchetypeElevator.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/AutoMovieArchetypeElevator/declareElevatorPart.ts#declareElevatorPart` and shares static tables from `src/internal/templates/AutoMovieArchetypeElevator/ELEVATOR_CONSTANTS.ts` (imported by `type` only for the public namespace, with zero runtime import cycle). The helper imports only `@automovie/interface` types, its sibling constants file, and public primitives `AutoMovieArchetypeContact`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeFinish`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeOutline`, `AutoMovieArchetypePart` (no legacy `models/`, `part-templates/`, `Math.*` or engine packages). It declares an `AutoMovieArchetypeDraw.draw` specification with header/return/leaf-clearance constraints, slide joints (including layered front/rear doors and optional repeated `floorButton{floor}` panel group when `panel` is provided), high-detail `AutoMovieArchetypeFinish` forms. Authored measures, symbolic expressions, colors, build overrides and invalid values pass unchanged into the part tree without local solving, fitting, tolerance, randomness or repair; `@automovie/geometry`, `@automovie/physics`, `@automovie/kinematics` and `@automovie/compiler` evaluate geometry, placement, mass, motion and findings.

Unresolved path: `src/internal/templates/AutoMovieArchetypeElevator/declareElevatorPart.ts:354` computes a constraint bound with host `Math.abs`; owner: Archetypes templates; repair: replace with symbolic declarations or public primitives and re-review.

- satisfied: false

# src/templates/architecture/AutoMovieArchetypeElevator.ts#AutoMovieArchetypeElevator.lift

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`lift` delegates once to `src/internal/templates/AutoMovieArchetypeElevator/declareElevatorLift.ts#declareElevatorLift`, which reuses `layoutElevatorLeaves`, `rearElevatorLeafId`, and `mirrorElevatorLeaves` from sibling `declareElevatorPart.ts` so arbitrary `leaves` layouts (including two half-width leaves both opening left: front `["leftDoor2", "leftDoor"]`, rear car `["rearLeftDoor2", "rearLeftDoor"]`, mirrored rear landing `["rightDoor2", "rightDoor"]`) share exact layering, overtaking offsets, and symbolic travel. It composes the car, dedicated front and rear landing-door assemblies (`head`, `jamb-left`, `jamb-right`, layered `<leaf>-leaf` slides, and `entrance` aperture site), and a dedicated `callPlate` assembly with `call` button and `callHeight`. When `rear` is `true`, rear landing leaves mirror the car's layout and reverse joint order so paired car and landing leaves move to the same side of the shaft. No stop, door travel, fit or clearance is evaluated or repaired in the template; the environment and compiler owners evaluate the resulting car and opening fills.

Unresolved path: `src/internal/templates/AutoMovieArchetypeElevator/declareElevatorPart.ts:354` computes a constraint bound with host `Math.abs`; owner: Archetypes templates; repair: replace with symbolic declarations or public primitives and re-review.

- satisfied: false
