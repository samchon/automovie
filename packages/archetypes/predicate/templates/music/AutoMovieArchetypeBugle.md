# src/templates/music/AutoMovieArchetypeBugle.ts#AutoMovieArchetypeBugle.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeBugle.part` delegates once to `src/internal/templates/bugle/declareBuglePart.ts#declareBuglePart`. That helper imports only `@automovie/interface`, the public primitives `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeContact` and `AutoMovieArchetypeMatter`, and the public type `AutoMovieArchetypeBugle.IPartParams`; it calls no legacy model and no other builder's private helper. Authored `bell`, `flare`, `length`, `tube`, `build` and `kg` pass unchanged through symbolic `AutoMovieArchetypeMeasure` expressions into the three straight brass runs, two torus bends, flared bell tube, mouthpiece tube and `grip`/`mouthpiece`/`bell` contact sites. Geometry, mass allocation, frame placement and findings remain owned by `@automovie/compiler`, `@automovie/geometry` and `@automovie/physics`.

- satisfied: true
