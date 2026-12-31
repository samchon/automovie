# src/templates/furniture/AutoMovieArchetypeMattress.ts#AutoMovieArchetypeMattress.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeMattress.part` delegates once to `src/internal/templates/mattress/declareMattressPart.ts#declareMattressPart`. That helper imports only `@automovie/interface`, the public primitives `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeContact` and `AutoMovieArchetypeMatter`, and the public type `AutoMovieArchetypeMattress.IPartParams`; it calls no legacy model and no other builder's private helper. Without `footLift`, one foam block spans both ends. With `footLift`, including `0`, two foam blocks meet at the crease, the hinged `footLift` member carries the foot grips, and the hinge limit is the symbolic `AutoMovieArchetypeMeasure` expression `atan(rise / sqrt(flap^2 - rise^2))`. Authored `size`, dimensions, `squeeze`, `mass` and `drawings` pass unchanged. Geometry, mass allocation, hinge evaluation and findings remain owned by `@automovie/compiler`, `@automovie/geometry` and `@automovie/physics`.

- satisfied: true
