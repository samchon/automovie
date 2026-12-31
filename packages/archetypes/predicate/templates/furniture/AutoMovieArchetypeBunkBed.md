# src/templates/furniture/AutoMovieArchetypeBunkBed.ts#AutoMovieArchetypeBunkBed.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/bunk-bed/declareBunkBedPart.ts#declareBunkBedPart`. That helper composes `assemble`, `box`, `block`, `tube`, `pad`, `grip` and `ledge` from their respective files in `src/internal/templates/bunk-bed/`. The helpers forward authored dimensions and symbolic `AutoMovieArchetypeMeasure` expressions to the public `AutoMovieArchetypePart`, `AutoMovieArchetypeContact` and `AutoMovieArchetypeMatter` primitives. Frame placement, box bounds, mass distribution, contact evaluation and nested copied posts are left to `@automovie/compiler` and `@automovie/geometry`; no random draw, tolerance, repair or solver is performed here. The written cases `src/templates/furniture/AutoMovieArchetypeBunkBed.test.ts#bunk bed declares two mattresses, guards and a four rung ladder` and `#bunk bed keeps named rungs when the rung count changes` exercise the declaration and named sites. They have not been executed in this review.

- satisfied: false
