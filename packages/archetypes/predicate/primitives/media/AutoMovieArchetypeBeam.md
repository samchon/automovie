# src/primitives/media/AutoMovieArchetypeBeam.ts#AutoMovieArchetypeBeam.part

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`part` delegates to `src/internal/primitives/beam/declareBeamPart.ts#declareBeamPart`. It composes one tapered round solid through the public `AutoMovieArchetypeTurned.solid` primitive using the authored length, base radius and tip radius, and passes the authored matter with its density mass rule into the solid. The same authored density, stiffness, length, radii, leaves, optional drag and damping are copied into one `stems` law entry for the leaf itself; the optional tip and leaf-area fields use their documented defaults. The builder assembles no geometry, evaluates no moment, deflection, mass or wind response, and contains no solver or tolerance. Shape construction and volume belong to `@automovie/geometry`, the beams product to `@automovie/compiler`, and the wind response to `@automovie/physics`; the helper uses only shared interface types and the public turned primitive.

- satisfied: true
