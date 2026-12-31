# src/templates/props/tool/AutoMovieArchetypeMop.ts#AutoMovieArchetypeMop.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/mop/declareMopPart.ts#declareMopPart`. The public file imports only `@automovie/interface` and its own helper; the helper imports only interface types and public `AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart` and `AutoMovieArchetypeTurned`. It builds the pad and turned shaft as leaves in nested pad-unit and root assemblies, places frame ports, declares surface and grip contacts through `Contact`, and wires the `roll` and `tilt` hinges. Pad position, pivot offsets, shaft length and swivel ranges are symbolic `Measure` expressions; Geometry evaluates the leaves, joints and sites while the compiler resolves values and reports invalid dimensions. Written cases `src/templates/props/tool/AutoMovieArchetypeMop.test.ts#mop stands on its pad at reference mass and height` and `#mop turns the pad on both swivel controls and reports faults` cover mass, bounds, sites, swivel poses and faults and are unexecuted here.

- satisfied: true
