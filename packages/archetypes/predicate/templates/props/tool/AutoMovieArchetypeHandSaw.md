# src/templates/props/tool/AutoMovieArchetypeHandSaw.ts#AutoMovieArchetypeHandSaw.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/handSaw/declareHandSawPart.ts#declareHandSawPart`. The public file imports only `@automovie/interface` and its own helper; the helper imports only interface types and public `AutoMovieArchetypeBar`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure` and `AutoMovieArchetypePart`. It declares a boxed blade, a bar handle through frame ports and face and grip contacts, and accepts a supplied handle under a base-mount slot. Blade and handle sizes and positions are symbolic `Measure` expressions; Geometry builds the solids and sites while the compiler resolves values and reports invalid dimensions. Written cases `src/templates/props/tool/AutoMovieArchetypeHandSaw.test.ts#hand saw declares its blade and heel handle at reference mass` and `#hand saw follows a longer blade and reports faulty dimensions` cover mass, bounds, contacts, varied blade length and faults and are unexecuted here.

- satisfied: true
