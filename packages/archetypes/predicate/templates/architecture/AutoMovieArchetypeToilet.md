# src/templates/architecture/AutoMovieArchetypeToilet.ts#AutoMovieArchetypeToilet.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeToilet.part` delegates once to `src/internal/templates/toilet/declareToiletPart.ts#declareToiletPart`. That helper imports only `@automovie/interface`, the public primitives `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeContact` and `AutoMovieArchetypeMatter`, and the public type `AutoMovieArchetypeToilet.IPartParams`; it calls no legacy model and no other builder's private helper. Authored dimensions, `open`, `flush`, `mass` and `drawings` pass unchanged through symbolic `AutoMovieArchetypeMeasure` expressions into the porcelain horseshoe bowl, pedestal, foot, rear, throat and tank leaves, the hinged `ring` horseshoe with `seat` site, the hinged `lid` (resting at `home: open`), the hinged `flush` stem/strut with `flushGrip` site, and the `lidOverRing` sum coupling (`range: [0, open]`). Bounds, frames, joint coupling enforcement, mass allocation and findings remain owned by `@automovie/compiler`, `@automovie/geometry` and `@automovie/physics`.

- satisfied: true
