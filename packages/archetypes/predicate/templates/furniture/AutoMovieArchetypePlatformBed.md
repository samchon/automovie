# src/templates/furniture/AutoMovieArchetypePlatformBed.ts#AutoMovieArchetypePlatformBed.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypePlatformBed.part` delegates once to `src/internal/templates/platform-bed/declarePlatformBedPart.ts#declarePlatformBedPart`. That helper imports only `@automovie/interface`, the public primitives `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeContact` and `AutoMovieArchetypeMatter`, and the public type `AutoMovieArchetypePlatformBed.IPartParams`; it calls no legacy model and no other builder's private helper. Authored `kind`, dimensions, `footHeight`, `squeeze`, `build`, `mass` and `drawings` pass unchanged through symbolic `AutoMovieArchetypeMeasure` expressions into the mattress, base and headboard, optional raised side boards and repeated feet, `top`/`leftSide`/`rightSide` sites, optional corner lift ledges, and x-axis mirror symmetry. Geometry, mass allocation, frame placement and findings remain owned by `@automovie/compiler`, `@automovie/geometry` and `@automovie/physics`.

- satisfied: true
