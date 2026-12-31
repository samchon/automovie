# src/templates/furniture/AutoMovieArchetypeBunkBed.ts#AutoMovieArchetypeBunkBed.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeBunkBed.part` delegates once to `src/internal/templates/bunk-bed/declareBunkBedPart.ts#declareBunkBedPart`. That helper imports only `@automovie/interface`, the public primitives `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeContact` and `AutoMovieArchetypeMatter`, and the public type `AutoMovieArchetypeBunkBed.IPartParams`; it calls no legacy model and no other builder's private helper. Authored dimensions, `rungs`, `build`, `mass`, optional mattress `squeeze` yields and `drawings` pass unchanged through symbolic `AutoMovieArchetypeMeasure` expressions into the repeated corner posts, lower and upper bases and mattresses (forwarding `yields: squeeze` to both mattresses), guard tubes, ladder stile, a `rungs` course of rung tubes with copy-expanded `rung` grips, `top`/`upperTop`/`leftSide`/`rightSide`/`guardGrip`/`ladderGrip` sites, four corner lift ledges, and x-axis mirror symmetry. Geometry, course placement, mass allocation and findings remain owned by `@automovie/compiler`, `@automovie/geometry` and `@automovie/physics`.

- satisfied: true
