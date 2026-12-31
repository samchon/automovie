# src/templates/props/tool/AutoMovieArchetypeBroom.ts#AutoMovieArchetypeBroom.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/broom/declareBroomPart.ts#declareBroomPart`. The public file imports only `@automovie/interface` and its own helper; the helper imports only `@automovie/interface` and public `AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart` and `AutoMovieArchetypeTurned`. It composes boxed head and bristles, a turned shaft (or caller-supplied `handle` slot preserving occurrence options and forwarding `grip`, `upperGrip` and `lowerGrip`), frame ports, contact sites and an optional bristle `lean` hinge on a rotated frame port. Sizes, shaft length, grip positions and lean limits are symbolic `Measure` expressions passed unchanged; Geometry builds solids, hinges and sites while the compiler binds values, resolves slots and reports invalid sizes.

- satisfied: true
