# src/templates/furniture/AutoMovieArchetypeLectern.ts#AutoMovieArchetypeLectern.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates to `src/internal/templates/lectern/declareLecternPart.ts#declareLecternPart`. All sloped dimensions use public symbolic `AutoMovieArchetypeMeasure` sine, cosine and tangent expressions over the authored slope and depth; no trigonometry is evaluated in the builder. The cabinet boards and reading board are Interface loft and box declarations emitted through `assemble.ts` and its local helpers over public primitives. Frames, bounds, mass, self-intersection and sloped-cabinet findings belong to `@automovie/compiler` and `@automovie/geometry`. Written cases `src/templates/furniture/AutoMovieArchetypeLectern.test.ts#lectern slopes its reading surface toward the speaker` and `#lectern uses authored slope and mass` were not executed in this review.

- satisfied: false
