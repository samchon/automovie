# src/templates/furniture/AutoMovieArchetypeHingedCabinet.ts#AutoMovieArchetypeHingedCabinet.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeHingedCabinet.part` delegates once to `src/internal/templates/hinged-cabinet/declareHingedCabinetPart.ts#declareHingedCabinetPart`. That helper imports only `@automovie/interface`, the public primitives `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeMatter` and `AutoMovieArchetypeUnits`, and the public type `AutoMovieArchetypeHingedCabinet.IPartParams`; it calls no legacy model, avoids any cycle with `AutoMovieArchetypeStorage`, and calls no other builder's private helper. Authored dimensions, `kind`, `model`, `mass` and `drawings` pass unchanged through symbolic `AutoMovieArchetypeMeasure` expressions into the carcass panels, optional locker legs and `shelf1` hat shelf, single locker door or mirrored wardrobe door pair with bar pulls and grip sites, `push` and `top` sites, and active-kind `model` draw choice. Geometry, mass allocation, frame placement and findings remain owned by `@automovie/compiler`, `@automovie/geometry` and `@automovie/physics`.

- satisfied: true
