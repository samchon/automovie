# src/templates/sport/equipment/AutoMovieArchetypeSki.ts#AutoMovieArchetypeSki.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates to `src/internal/templates/sport-equipment/declareSkiPart.ts#declareSkiPart`. The helper composes `@automovie/interface` declarations and public primitives (`AutoMovieArchetypeContact`, `AutoMovieArchetypeCoupling`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`), declaring a `draw` block (`thickness` band, `heelLift`/`stance` limits, `mass`/`linearMass` laws, tip/tail binding clearance constraints, and `size` choice across `163cm`/`169cm`/`175cm`/`180cm` and `specimen`), and mapping the authored loft profile, camber, bindings, heel hinge and release channel into one assembly. The coupling holds `heelLift` while `bindingRelease` is zero through public `AutoMovieArchetypeCoupling.release` and `hold`. The compiler and geometry/physics engines evaluate draw rules, the loft, mass, hinge travel and coupling; the helper performs no local numerical evaluation, tolerance, random draw, fallback repair or store. Optional binding branches omit their child uses and controls together.

- satisfied: true
