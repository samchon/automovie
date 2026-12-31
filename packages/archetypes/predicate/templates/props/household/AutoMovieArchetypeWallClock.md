# src/templates/props/household/AutoMovieArchetypeWallClock.ts#AutoMovieArchetypeWallClock.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/wallClock/declareWallClockPart.ts#declareWallClockPart`. The public file imports only `@automovie/interface` and its own helper; the helper imports only interface types and public `AutoMovieArchetypeContact`, `AutoMovieArchetypeCoupling`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart` and `AutoMovieArchetypeTurned`. It maps authored sizes into turned case, dial and arbor leaves, twelve drawn hour-mark boxes and three boxed hand leaves on frame ports with per-hand hinges; it declares the wall contact through `Contact` and second-to-minute and second-to-hour follower couplings through `Coupling`. Symbolic `Measure` expressions state positions, faces and mark angles; Geometry builds solids, marks, faces and poses while the compiler binds values, solves follower couplings and reports invalid dimensions.

- satisfied: true
