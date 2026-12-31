# src/templates/sport/equipment/AutoMovieArchetypeSnowboard.ts#AutoMovieArchetypeSnowboard.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates to `src/internal/templates/sport-equipment/declareSnowboardPart.ts#declareSnowboardPart`. The helper composes only shared `@automovie/interface` declarations and public primitives (AutoMovieArchetypeContact, AutoMovieArchetypeCoupling, AutoMovieArchetypeLocalFrame, AutoMovieArchetypeMeasure, AutoMovieArchetypePart), declaring the lofted waisted deck, pads, highbacks, hinged straps, and the `frontBuckle`/`rearBuckle` release channels with `hold` couplings. The compiler and geometry/physics engines evaluate loft geometry, mass, hinge travel and couplings; the helper performs no local numerical evaluation, tolerance, random draw, fallback repair or store. Optional parts and dependents are omitted together.

- satisfied: true
