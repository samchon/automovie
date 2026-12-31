# src/templates/props/household/AutoMovieArchetypeWallClock.ts#AutoMovieArchetypeWallClock.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/wallClock/declareWallClockPart.ts#declareWallClockPart`. The public file imports only `@automovie/interface` and its own helper; the helper imports only interface types and public `AutoMovieArchetypeContact`, `AutoMovieArchetypeCoupling`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart` and `AutoMovieArchetypeTurned`. It maps the authored sizes into turned case, dial and arbor leaves, twelve drawn hour-mark boxes, and three boxed hand leaves on frame ports with per-hand hinges; it declares the wall site through `Contact` and the second-to-minute and second-to-hour follower couplings through `Coupling`. Symbolic `Measure` expressions express positions, hand faces and mark angles; Geometry builds the solids, marks, faces and poses, while the compiler binds values, solves the follower couplings and reports invalid dimensions. Written cases `src/templates/props/household/AutoMovieArchetypeWallClock.test.ts#wall clock hangs with its back on the wall and three hands` and `#wall clock drives minute and hour hands from the second hand` cover size, mass, sites, controls, gearing and faults and are unexecuted here.

- satisfied: true
