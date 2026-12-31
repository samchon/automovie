# src/templates/props/household/AutoMovieArchetypeTissue.ts#AutoMovieArchetypeTissue.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/tissue/declareTissuePart.ts#declareTissuePart`. The public file imports only `@automovie/interface` and its own helper; the helper imports only interface types, public `AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure` and `AutoMovieArchetypePart`, and the public tissue type. It maps authored sizes into a convex sheet, passes the authored areal-mass expression `0.037 * width * length` or explicit `kg` unchanged, and builds grip and face contacts through public contacts. Geometry constructs the sheet, mass, yields and sites while the compiler binds symbolic values and reports invalid dimensions; no hidden calculation or repair is performed.

- satisfied: true
