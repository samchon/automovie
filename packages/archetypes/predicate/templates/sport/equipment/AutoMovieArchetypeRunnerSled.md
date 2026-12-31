# src/templates/sport/equipment/AutoMovieArchetypeRunnerSled.ts#AutoMovieArchetypeRunnerSled.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates to `src/internal/templates/sport-equipment/declareRunnerSledPart.ts#declareRunnerSledPart`. The helper composes only shared `@automovie/interface` declarations and public primitives (AutoMovieArchetypeBar, AutoMovieArchetypeContact, AutoMovieArchetypeLocalFrame, AutoMovieArchetypeMeasure, AutoMovieArchetypePart), declaring the deck, runners, knees, curls, steering bar, steering hinge, runner bend declarations and contact sites. The compiler and geometry/physics engines evaluate geometry, mass, hinge and bend travel; the helper uses no local numerical evaluation, tolerance, random draw, fallback repair or store. Optional branches omit their child uses and dependents together.

- satisfied: true
