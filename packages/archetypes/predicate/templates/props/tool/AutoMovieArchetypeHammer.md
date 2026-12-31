# src/templates/props/tool/AutoMovieArchetypeHammer.ts#AutoMovieArchetypeHammer.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/hammer/declareHammerPart.ts#declareHammerPart`. The public file imports only `@automovie/interface` and its own helper; the helper imports only interface types and public `AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart` and `AutoMovieArchetypeTurned`. It composes a turned handle and boxed head through frame ports, supports a supplied handle under a base-mount slot, and exposes face and grip sites through `Contact`. Positions, lengths and masses are symbolic `Measure` expressions or authored measured values; Geometry builds the solids and sites and the compiler binds values and reports faults. Written cases `src/templates/props/tool/AutoMovieArchetypeHammer.test.ts#hammer stands on its butt at reference length and mass` and `#hammer follows a longer handle and reports faulty dimensions` cover mass, bounds, contacts, varied length and faults and are unexecuted here.

- satisfied: true
