# src/templates/music/AutoMovieArchetypeWindInstrument.ts#AutoMovieArchetypeWindInstrument.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeWindInstrument.part` delegates once to `src/internal/templates/wind-instrument/declareWindInstrumentPart.ts#declareWindInstrumentPart`. That helper imports only `@automovie/interface`, the public primitives `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeContact` and `AutoMovieArchetypeMatter`, and the public type `AutoMovieArchetypeWindInstrument.IPartParams`; it calls no legacy model and no other builder's private helper. Authored dimensions, `kind`, `build` and `kg` pass unchanged through symbolic `AutoMovieArchetypeMeasure` expressions into the flute (body tube, rings, lip plate, embouchure, hinged keys with symbolic `asin` travel), saxophone (body, bow torus, bell, neck, mouthpiece, strap ring, hinged keys and key rows), or trumpet (lead/return/bell tubes, bell flare, mouthpiece, sliding `tuningSlide`, three sliding valves with buttons and `leftGrip`/`rightGrip`/`bell` sites). Geometry, kinematics, mass allocation and findings remain owned by `@automovie/compiler`, `@automovie/geometry` and `@automovie/physics`.

- satisfied: true
