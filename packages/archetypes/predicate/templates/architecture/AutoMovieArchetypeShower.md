# src/templates/architecture/AutoMovieArchetypeShower.ts#AutoMovieArchetypeShower.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeShower.part` delegates once to `src/internal/templates/shower/declareShowerPart.ts#declareShowerPart`. That helper imports only `@automovie/interface`, the public primitives `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeContact` and `AutoMovieArchetypeMatter`, and the public type `AutoMovieArchetypeShower.IPartParams`; it calls no legacy model and no other builder's private helper. Authored dimensions, symbolic expressions, `valveTurn`, `mass`, `build` and `drawings` pass into `box` and `tube` leaves, the `control` hinge (`[0, valveTurn]`), and the `top`, `threshold`, `entry`, `seat`, `spray` and `controlFace` contact sites through symbolic `AutoMovieArchetypeMeasure` expressions without local placement, mass, fit or clearance calculation. The optional `sprayRing` course fixture (`pouring` channel, `limitCount` draw and `stream` outputs) is emitted only when `stream` is provided. Bounds, frame placement, mass allocation, stream distribution, contact resolution and findings remain owned by `@automovie/compiler`, `@automovie/geometry` and `@automovie/physics`.

- satisfied: true
