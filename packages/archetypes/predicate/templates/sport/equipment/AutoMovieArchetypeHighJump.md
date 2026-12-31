# src/templates/sport/equipment/AutoMovieArchetypeHighJump.ts#AutoMovieArchetypeHighJump.part  ## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation  `part` delegates to `src/internal/templates/sport-equipment/declareHighJumpPart.ts#declareHighJumpPart`. The helper composes only shared `@automovie/interface` declarations and public primitives (AutoMovieArchetypeBlock, AutoMovieArchetypeContact, AutoMovieArchetypeLocalFrame, AutoMovieArchetypeMeasure, AutoMovieArchetypePart, AutoMovieArchetypeTurned), naming parts, mapping authored sizes, colours, materials and sites into leaf and assembly declarations, and wiring fixed or articulated joins. All geometry, placement, mass, contact, fit and clearance evaluation is left to the compiler and geometry/physics owners; no local calculation, tolerance, random draw, fallback repair or store is used. Optional branches omit their child uses and dependents together.  - satisfied: true

# 
src/templates/sport/equipment/AutoMovieArchetypeHighJump.ts
#AutoMovieArchetypeHighJump.crossbarPart

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`crossbarPart` delegates to `src/internal/templates/sport-equipment/declareCrossbarPart.ts#declareCrossbarPart`. It declares one public `AutoMovieArchetypeBar` between bar leaf with a measured mass and a point site at its origin; authored length, diameter, mass and colour pass unchanged to the compiler, which evaluates the bar geometry and mass. No local calculation, tolerance, random draw or fallback repair is performed.

- satisfied: true

