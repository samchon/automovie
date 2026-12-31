# src/templates/architecture/AutoMovieArchetypeCrowdBarrier.ts#AutoMovieArchetypeCrowdBarrier.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/AutoMovieArchetypeCrowdBarrier/declareCrowdBarrierPart.ts#declareCrowdBarrierPart` and shares static tables from `src/internal/templates/AutoMovieArchetypeCrowdBarrier/CROWD_BARRIER_CONSTANTS.ts` (imported by `type` only for the public namespace, with zero runtime import cycle). The helper imports only `@automovie/interface` types, its sibling constants file, and public primitives `AutoMovieArchetypeContact`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeFinish`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart` (no legacy `models/`, `part-templates/`, `Math.*` or engine packages). It declares an `AutoMovieArchetypeDraw.draw` specification, mirror symmetries, high-detail `AutoMovieArchetypeFinish` forms. Authored measures, symbolic expressions, colors, build overrides and invalid values pass unchanged into the part tree without local solving, fitting, tolerance, randomness or repair; `@automovie/geometry`, `@automovie/physics`, `@automovie/kinematics` and `@automovie/compiler` evaluate geometry, placement, mass, motion and findings.

- satisfied: true
