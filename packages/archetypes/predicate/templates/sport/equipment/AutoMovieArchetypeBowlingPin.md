# src/templates/sport/equipment/AutoMovieArchetypeBowlingPin.ts#AutoMovieArchetypeBowlingPin.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates to `src/internal/templates/sport-equipment/declareBowlingPinPart.ts#declareBowlingPinPart`. The helper composes only shared `@automovie/interface` declarations and public primitives (AutoMovieArchetypeContact, AutoMovieArchetypeLocalFrame, AutoMovieArchetypeMeasure, AutoMovieArchetypePart, AutoMovieArchetypeTurned, AutoMovieArchetypeUnits), naming parts, mapping authored sizes, colours, materials and sites into leaf and assembly declarations, and wiring fixed or articulated joins, courses, bends or couplings. All geometry, placement, mass, contact, fit, clearance, bend and articulation evaluation is left to the compiler and geometry/physics owners; no local numerical evaluation, tolerance, random draw, fallback repair, alias or store is used. Optional branches omit their child uses and dependents together.

- satisfied: true
