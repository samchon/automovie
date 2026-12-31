# src/templates/music/AutoMovieArchetypeDrumstick.ts#AutoMovieArchetypeDrumstick.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeDrumstick.part` delegates once to `src/internal/templates/drumstick/declareDrumstickPart.ts#declareDrumstickPart`. That helper imports only `@automovie/interface`, the public primitives `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeMatter` and `AutoMovieArchetypeUnits`, and the public type `AutoMovieArchetypeDrumstick.IPartParams`; it calls no legacy model and no other builder's private helper. Authored `length`, `diameter`, `bead`, `grip`, `shaftFraction`, `neckRatio` and `kg` pass unchanged through symbolic `AutoMovieArchetypeMeasure` expressions into the shaft tube, tapered neck tube, spherical bead and `grip`/`face` sites. Geometry, mass allocation, frame placement and findings remain owned by `@automovie/compiler`, `@automovie/geometry` and `@automovie/physics`.

- satisfied: true
