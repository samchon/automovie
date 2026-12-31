# src/templates/props/household/AutoMovieArchetypeTissue.ts#AutoMovieArchetypeTissue.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/tissue/declareTissuePart.ts#declareTissuePart`. The public file imports only `@automovie/interface` and its own helper; the helper imports only interface types, public `AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure` and `AutoMovieArchetypePart`, and the public tissue type. It maps authored sizes into a convex sheet, computes only the symbolic areal-mass expression `0.037 * width * length` (the measured paper mass per square metre), passes an explicit `kg` unchanged, and builds grip and face sites with public contacts. Geometry constructs the sheet, mass, yields and sites; the compiler binds symbolic values and reports invalid dimensions. Written cases `src/templates/props/household/AutoMovieArchetypeTissue.test.ts#tissue lies flat at its size and mass with grip and face` and `#tissue binds symbolic sizes and carries measured sheet yield` cover dimensions, mass, contacts, yield data and a negative-thickness fault and are unexecuted here.

- satisfied: true
