# src/templates/props/tool/AutoMovieArchetypeCraftTool.ts#AutoMovieArchetypeCraftTool.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/craftTool/declareCraftToolPart.ts#declareCraftToolPart`. The public file imports only `@automovie/interface` and its own helper; the helper imports only interface types and public `AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart` and `AutoMovieArchetypeTurned`. It selects the authored kind and form, declares turned shaft, hairs, torus loop and knob leaves on frame ports with optional supplied handle, and exposes grip, tip, stitch and eye sites through `Contact`. Lengths, radii, positions and profile stations are symbolic `Measure` expressions; Geometry builds the solids and sites while the compiler binds values, resolves choices and reports invalid dimensions. Written cases `src/templates/props/tool/AutoMovieArchetypeCraftTool.test.ts#craft tool declares its kind along +Z with grip and tip` and `#craft tool kind controls sites and reports faulty sizes` cover kind-dependent geometry and sites and faults and are unexecuted here.

- satisfied: true
