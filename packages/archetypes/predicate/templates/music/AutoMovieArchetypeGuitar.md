# src/templates/music/AutoMovieArchetypeGuitar.ts#AutoMovieArchetypeGuitar.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeGuitar.part` delegates once to `src/internal/templates/guitar/declareGuitarPart.ts#declareGuitarPart`. That helper imports only `@automovie/interface`, the public primitives `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeMatter` and `AutoMovieArchetypeUnits`, and the public type `AutoMovieArchetypeGuitar.IPartParams`; it calls no legacy model and no other builder's private helper. Authored dimensions, `handed`, `build` and `kg` pass unchanged through symbolic `AutoMovieArchetypeMeasure` expressions (including symbolic `power(2, -fret / 12)` equal-temperament ratios) into the body, top plate, neck, fingerboard, nut, headstock, bridge, saddle, strap buttons, six strings with endless tuning peg hinges, counted `fret` group (`fretWire{fret}`, `fret{fret}` and `string{1..6}Fret{fret}` sites), and `lap`/`strapTail`/`strapHeel`/`neck`/`body`/`string{1..6}` sites. Geometry, group expansion, mass allocation and findings remain owned by `@automovie/compiler`, `@automovie/geometry` and `@automovie/physics`.

- satisfied: true
