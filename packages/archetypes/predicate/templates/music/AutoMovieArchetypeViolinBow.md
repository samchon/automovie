# src/templates/music/AutoMovieArchetypeViolinBow.ts#AutoMovieArchetypeViolinBow.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeViolinBow.part` delegates once to `src/internal/templates/violin-bow/declareViolinBowPart.ts#declareViolinBowPart`. That helper imports only `@automovie/interface`, the public primitives `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeContact` and `AutoMovieArchetypeMatter`, and the public type `AutoMovieArchetypeViolinBow.IPartParams`; it calls no legacy model and no other builder's private helper. Authored dimensions, optional `give` and `kg` pass unchanged through symbolic `AutoMovieArchetypeMeasure` expressions into the stick strut (with optional `stickSag` channel and `stickSagBend` free bend when `give` is specified), frog box, head box, hair ribbon box and `grip`/`hairFrog`/`hairTip` sites. Geometry, mass allocation, frame placement and findings remain owned by `@automovie/compiler`, `@automovie/geometry` and `@automovie/physics`.

- satisfied: true
