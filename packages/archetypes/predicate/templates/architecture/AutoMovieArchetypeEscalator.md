# src/templates/architecture/AutoMovieArchetypeEscalator.ts#AutoMovieArchetypeEscalator.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/AutoMovieArchetypeEscalator/declareEscalatorPart.ts#declareEscalatorPart` and shares static tables from `src/internal/templates/AutoMovieArchetypeEscalator/ESCALATOR_CONSTANTS.ts` (imported by `type` only for the public namespace, with zero runtime import cycle). The helper imports only `@automovie/interface` types, its sibling constants file, and public primitives `AutoMovieArchetypeContact`, `AutoMovieArchetypeCoupling`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeFinish`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart` (no legacy `models/`, `part-templates/`, `Math.*` or engine packages). It declares an `AutoMovieArchetypeDraw.draw` specification (with EN 115-1 `incline`/`speed`/`rise` transition choices in rated mode, custom `transition` radii/level mode, symbolic transition laws for `flat`/`lowerRun`/`upperRun`/`tangentRise`/`tangentLength`/`tangentRun`, and the tangent-rise and handrail constraints), rig channels, mirror symmetries, and high-detail `AutoMovieArchetypeFinish` forms. Authored measures, symbolic expressions, colors, build overrides and invalid values pass unchanged into the part tree without local solving, fitting, tolerance, randomness or repair; `@automovie/geometry`, `@automovie/physics`, `@automovie/kinematics` and `@automovie/compiler` evaluate geometry, placement, mass, motion and findings.

- satisfied: true

# src/templates/architecture/AutoMovieArchetypeEscalator.ts#AutoMovieArchetypeEscalator.way

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`way` delegates once to `src/internal/templates/AutoMovieArchetypeEscalator/declareEscalatorWay.ts#declareEscalatorWay`, which returns the authored lower and upper anchors, maps the authored `runs` sign to the documented travel direction, preserves optional height and defaults only the absent id to `steps`. It states the fixed landing/curve/incline point line and performs no incline geometry, clearance or trajectory calculation; the environment and compiler owners consume the anchors and direction.

- satisfied: true
