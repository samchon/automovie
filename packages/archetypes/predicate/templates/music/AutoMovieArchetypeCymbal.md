# src/templates/music/AutoMovieArchetypeCymbal.ts#AutoMovieArchetypeCymbal.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeCymbal.part` delegates once to `src/internal/templates/cymbal/declareCymbalPart.ts#declareCymbalPart`. That helper imports only `@automovie/interface`, the public primitives `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeMatter` and `AutoMovieArchetypeUnits`, and the public type `AutoMovieArchetypeCymbal.IPartParams`; it calls no legacy model and no other builder's private helper. Authored dimensions and `kg` pass unchanged through symbolic `AutoMovieArchetypeMeasure` expressions into the hinged `plate`/`bell` discs (`tilt`), `felt`, `mast`, three bearing frames with strut legs and rubber feet, and `edge`/`bell` sites. Geometry, kinematics, mass allocation and findings remain owned by `@automovie/compiler`, `@automovie/geometry` and `@automovie/physics`.

- satisfied: true
