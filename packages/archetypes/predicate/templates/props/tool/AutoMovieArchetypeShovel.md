# src/templates/props/tool/AutoMovieArchetypeShovel.ts#AutoMovieArchetypeShovel.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/shovel/declareShovelPart.ts#declareShovelPart`. The public file imports only `@automovie/interface` and its own helper; the helper imports only interface types and public `AutoMovieArchetypeBar`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart` and `AutoMovieArchetypeTurned`. It composes a boxed blade, a turned shaft and a crossbar through frame ports and declares face, step, support-grip and grip contacts. Shaft lengths, positions and contact lengths are symbolic `Measure` expressions; Geometry builds the solids and sites, and the compiler resolves values and reports invalid dimensions. Written cases `src/templates/props/tool/AutoMovieArchetypeShovel.test.ts#shovel stands on its blade edge at reference mass and height` and `#shovel follows a longer shaft and reports faulty spans` cover mass, bounds, contacts, varying length and faults and are unexecuted here.

- satisfied: true
