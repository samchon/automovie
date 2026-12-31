# src/templates/props/tool/AutoMovieArchetypeBroom.ts#AutoMovieArchetypeBroom.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/broom/declareBroomPart.ts#declareBroomPart`. The public file imports only `@automovie/interface` and its own helper; the helper imports only interface types and public `AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart` and `AutoMovieArchetypeTurned`. It composes boxed head and bristles, a turned shaft, frame ports and contact sites, and declares an optional bristle lean hinge on a rotated frame port. Sizes, shaft length, grip positions and lean limits are symbolic `Measure` expressions passed unchanged; Geometry builds the solids and joints and the compiler resolves values and reports invalid sizes. Written cases `src/templates/props/tool/AutoMovieArchetypeBroom.test.ts#broom stands on its bristles at reference size and mass` and `#broom adds a lean control and reports invalid sizes` cover mass, bounds, sites, lean motion and faults and are unexecuted here.

- satisfied: true
