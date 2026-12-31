# src/templates/furniture/AutoMovieArchetypeCrib.ts#AutoMovieArchetypeCrib.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates to `src/internal/templates/crib/declareCribPart.ts#declareCribPart`. The helper composes boxes, tubes and contacts through `assemble.ts` and its local helpers over public `AutoMovieArchetypePart`, `AutoMovieArchetypeContact` and `AutoMovieArchetypeMatter` primitives. All authored dimensions, symbolic sums and products remain Interface declarations; solid extent, mass normalization, contact frames and finding order are evaluated by `@automovie/geometry` and the compiler. No local tolerance, repair, clearance or random draw exists. The cases `src/templates/furniture/AutoMovieArchetypeCrib.test.ts#crib declares its mattress, rails and corner grips` and `#crib keeps the named slat count independent of mass` are written but not executed in this review.

- satisfied: false
