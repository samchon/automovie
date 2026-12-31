# src/templates/furniture/AutoMovieArchetypeTable.ts#AutoMovieArchetypeTable.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeTable.part` delegates once to `src/internal/templates/table/declareTablePart.ts#declareTablePart`. That helper imports only `@automovie/interface`, the public primitives `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeMatter` and `AutoMovieArchetypeUnits`, and the public type `AutoMovieArchetypeTable.IPartParams`; it calls no legacy model and no other builder's private helper. Authored dimensions, `kind`, `form`, `size`, `mass` and `drawings` pass unchanged through symbolic `AutoMovieArchetypeMeasure` expressions into the oak top, either four repeated leg tubes, two hollow pedestal cases, or one hollow base case, the `top`/`stack`/`face`/`back`/`left`/`right`/`perchEdge` sites, corner lifting grips when `support !== "base"`, x-axis mirror symmetry, and the active-kind `size` draw choice. Geometry, mass allocation, frame placement and findings remain owned by `@automovie/compiler`, `@automovie/geometry` and `@automovie/physics`.

- satisfied: true
