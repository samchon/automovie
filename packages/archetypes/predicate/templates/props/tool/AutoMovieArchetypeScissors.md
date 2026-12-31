# src/templates/props/tool/AutoMovieArchetypeScissors.ts#AutoMovieArchetypeScissors.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/scissors/declareScissorsPart.ts#declareScissorsPart`. The public file imports only `@automovie/interface` and its own helper; the helper imports only interface types and public `AutoMovieArchetypeBar`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart` and `AutoMovieArchetypeTurned`. It composes boxed blades, bar shanks and torus rings in lower and hinged upper units, accepts supplied handles and blades under base-mount slots, and exposes ring, edge and tip contacts through `Contact`. Positions, ring radii and hinge range are symbolic `Measure` expressions; Geometry builds solids, hinge and sites while the compiler resolves values and reports invalid dimensions.

- satisfied: true
