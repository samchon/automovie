# src/templates/music/AutoMovieArchetypeViolin.ts#AutoMovieArchetypeViolin.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeViolin.part` delegates once to `src/internal/templates/violin/declareViolinPart.ts#declareViolinPart`. That helper imports only `@automovie/interface`, the public primitives `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeContact` and `AutoMovieArchetypeMatter`, and the public type `AutoMovieArchetypeViolin.IPartParams`; it calls no legacy model and no other builder's private helper. Authored dimensions, `size`, `handed`, `build` (`ribs`, `plate`, `outline`, `soundHole`, `soundHoleCorner`, `stops`, `neck`, `pegs`, `endButton`) and `kg` pass unchanged through symbolic `AutoMovieArchetypeMeasure` expressions (including symbolic `power(2, -s / 12)` stop ratios) into the shaped inset hollow rib extrusion (`body`, one inner hole), full-outline back extrusion (`back`, no holes), belly extrusion (`belly`, two rounded sound-hole openings), neck, fingerboard, bridge, pegbox, end button, four strings with endless tuning peg hinges, bow/stop sites and `neck` grip site. Geometry, mass allocation, frame placement and findings remain owned by `@automovie/compiler`, `@automovie/geometry` and `@automovie/physics`.

- satisfied: true
