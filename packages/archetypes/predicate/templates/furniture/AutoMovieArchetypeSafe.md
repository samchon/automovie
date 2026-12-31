# src/templates/furniture/AutoMovieArchetypeSafe.ts#AutoMovieArchetypeSafe.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeSafe.part` delegates once to `src/internal/templates/safe/declareSafePart.ts#declareSafePart`. That helper imports only `@automovie/interface`, the public primitives `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeMatter` and `AutoMovieArchetypeUnits`, and the public type `AutoMovieArchetypeSafe.IPartParams`; it calls no legacy model and no other builder's private helper. Authored dimensions, `hinge`, `shelves`, `handleTurn`, `build`, `mass` and `drawings` pass unchanged through symbolic `AutoMovieArchetypeMeasure` expressions into the hollow steel body, stiles, rails, hinged `door`, hinged `handle` lever/spindle with `handleGrip`, endless `dial` with `dialFace`, `combination` release channel, `doorCatch`/`handleCatch` sum couplings, four native assembly `draw` fit constraints when numeric dimensions are provided, `inside`/`top` sites, and the counted `shelves` group (`shelf{shelf}`). Geometry, catch enforcement, group expansion, mass allocation and findings remain owned by `@automovie/compiler`, `@automovie/geometry` and `@automovie/physics`.

- satisfied: true
