# src/templates/architecture/AutoMovieArchetypeTap.ts#AutoMovieArchetypeTap.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeTap.part` delegates once to `src/internal/templates/tap/declareTapPart.ts#declareTapPart`. That helper imports only `@automovie/interface`, the public primitives `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeContact` and `AutoMovieArchetypeMatter`, and the public type `AutoMovieArchetypeTap.IPartParams`; it calls no legacy model and no other builder's private helper. Authored dimensions (`height`, `diameter`, `reach`, `outlet`, `spoutDiameter`, `leverWidth`, `leverHeight`, `leverDepth`, `turn`, `lift`), `mass` and `drawings` pass unchanged through symbolic `AutoMovieArchetypeMeasure` expressions into the fixed `body` and `spout` tubes, the serial `lever` (empty frame) and `lift` hinges, the moving `lever` box, and the `mouth` and `leverGrip` contact sites. The `pouring` channel and `water` stream output are omitted when `stream` is absent. Geometry, kinematics, mass allocation, stream output and findings remain owned by `@automovie/compiler`, `@automovie/geometry` and `@automovie/physics`.

- satisfied: true
