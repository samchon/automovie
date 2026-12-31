# src/templates/architecture/AutoMovieArchetypeDrawbridge.ts#AutoMovieArchetypeDrawbridge.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/AutoMovieArchetypeDrawbridge/declareDrawbridgePart.ts#declareDrawbridgePart` and shares static tables from `src/internal/templates/AutoMovieArchetypeDrawbridge/DRAWBRIDGE_CONSTANTS.ts` (imported by `type` only for the public namespace, with zero runtime import cycle). The helper imports only `@automovie/interface` types, its sibling constants file, and public primitives `AutoMovieArchetypeContact`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeFinish`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart` (no legacy `models/`, `part-templates/`, `Math.*` or engine packages). It declares an `AutoMovieArchetypeDraw.draw` specification (including the non-overlapping plank-gap constraint keeping `length - pin - planks * joint > 0`), hinge joints, mirror symmetries, and high-detail `AutoMovieArchetypeFinish` forms. Authored measures, symbolic expressions, colors, build overrides and invalid values pass unchanged into the part tree without local solving, fitting, tolerance, randomness or repair; `@automovie/geometry`, `@automovie/physics`, `@automovie/kinematics` and `@automovie/compiler` evaluate geometry, placement, mass, motion and findings.

- satisfied: true

# src/templates/architecture/AutoMovieArchetypeDrawbridge.ts#AutoMovieArchetypeDrawbridge.way

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`way` delegates once to `src/internal/templates/AutoMovieArchetypeDrawbridge/declareDrawbridgeWay.ts#declareDrawbridgeWay`, which returns the authored `from`, `to`, optional `height` and optional `direction` unchanged, adds the documented default id `top` only when absent, and states the fixed `heel`/`top`/`toe` point line and `leaf` joint for the placing environment. It evaluates no position, clearance or travel. The environment and compiler owners consume the way anchors and joint.

- satisfied: true
