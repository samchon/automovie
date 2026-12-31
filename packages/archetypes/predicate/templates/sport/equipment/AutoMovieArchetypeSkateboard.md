# src/templates/sport/equipment/AutoMovieArchetypeSkateboard.ts#AutoMovieArchetypeSkateboard.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates to `src/internal/templates/sport-equipment/declareSkateboardPart.ts#declareSkateboardPart`. The helper composes only shared `@automovie/interface` declarations and public primitives (AutoMovieArchetypeContact, AutoMovieArchetypeLocalFrame, AutoMovieArchetypeMeasure, AutoMovieArchetypePart), declaring the deck, trucks, wheels, truck lean hinges, wheel spin hinges, sites and authored dimensions. Geometry, mass, hinge steer, spin, clearance and travel are left to the compiler and geometry/physics owners; the helper performs no local numerical evaluation, tolerance, random draw, fallback repair or store. Authored faults are passed to the compiler unchanged.

- satisfied: true
