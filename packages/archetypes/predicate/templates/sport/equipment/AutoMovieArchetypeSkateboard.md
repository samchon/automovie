# src/templates/sport/equipment/AutoMovieArchetypeSkateboard.ts#AutoMovieArchetypeSkateboard.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates to `src/internal/templates/sport-equipment/declareSkateboardPart.ts#declareSkateboardPart`. The helper composes `@automovie/interface` declarations and public primitives (`AutoMovieArchetypeContact`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`), declaring a `draw` block (`kick`/`lean`/`pivot` angle limits, `noseReach`/`tailReach` laws, corner/hanger constraints, and `model` choice across `7.75x31.75`, `8.5x33.5` and `specimen`), the deck, trucks, wheels, truck lean hinges, wheel spin hinges, sites and authored dimensions. Geometry, draw validation, mass, hinge steer, spin, clearance and travel are left to the compiler and geometry/physics owners; the helper performs no local numerical evaluation, tolerance, random draw, fallback repair or store. Authored faults are passed to the compiler unchanged.

- satisfied: true
