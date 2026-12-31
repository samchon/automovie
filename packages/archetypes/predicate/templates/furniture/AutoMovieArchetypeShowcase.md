# src/templates/furniture/AutoMovieArchetypeShowcase.ts#AutoMovieArchetypeShowcase.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeShowcase.part` delegates once to `src/internal/templates/showcase/declareShowcasePart.ts#declareShowcasePart`. That helper imports only `@automovie/interface`, the public primitives `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeMatter` and `AutoMovieArchetypeUnits`, and the public type `AutoMovieArchetypeShowcase.IPartParams`; it calls no legacy model and no other builder's private helper. Authored dimensions, `model`, `shelves`, `mass` and `drawings` pass unchanged through symbolic `AutoMovieArchetypeMeasure` expressions into the base, repeated corner posts, glass top/front/ends, mirrored sliding `leftDoor`/`rightDoor` panes with finger slots and `leftPull`/`rightPull` ledge sites, `top`/`edge`/`inside` sites, counted `shelves` group (`shelf{shelf}`), and `model` draw choice. Geometry, group expansion, mass allocation and findings remain owned by `@automovie/compiler`, `@automovie/geometry` and `@automovie/physics`.

- satisfied: true
