# src/templates/music/AutoMovieArchetypeDrumKit.ts#AutoMovieArchetypeDrumKit.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeDrumKit.part` delegates once to `src/internal/templates/drum-kit/declareDrumKitPart.ts#declareDrumKitPart`. That helper imports only `@automovie/interface`, the public primitives `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeCoupling`, `AutoMovieArchetypeMatter` and `AutoMovieArchetypeUnits`, and the public type `AutoMovieArchetypeDrumKit.IPartParams`; it calls no legacy model and no other builder's private helper. Authored dimensions, `build` and `kg` pass unchanged through symbolic `AutoMovieArchetypeMeasure` expressions into the bass drum, snare, high tom, floor tom, throne, hi-hat, ride/crash cymbals on tripod stands, kick/hi-hat pedals, `kickBeaterFollows` and `hiHatRodFollows` follower couplings, `hungCymbals` loose-joint/felt declarations and all drum/cymbal/pedal/seat sites. Geometry, dynamics, couplings, mass allocation and findings remain owned by `@automovie/compiler`, `@automovie/geometry` and `@automovie/physics`.

- satisfied: true
