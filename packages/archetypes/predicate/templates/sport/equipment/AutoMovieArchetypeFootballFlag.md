# src/templates/sport/equipment/AutoMovieArchetypeFootballFlag.ts#AutoMovieArchetypeFootballFlag.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates to `src/internal/templates/sport-equipment/declareFootballFlagPart.ts#declareFootballFlagPart`. The helper composes only shared `@automovie/interface` declarations and public primitives (AutoMovieArchetypeContact, AutoMovieArchetypeLocalFrame, AutoMovieArchetypeMeasure, AutoMovieArchetypePart, AutoMovieArchetypeSketch), using a public chained `Part.course` for the per-strip hinges (`fold1..foldN-1`) and grouping for grip, fold-grip and tip exports. The compiler and geometry/physics engines evaluate geometry, mass, chain travel and sites; the helper uses no local numerical evaluation, tolerance, random draw, fallback repair or store. Invalid strip counts are passed to the compiler, which builds no members.

- satisfied: true
