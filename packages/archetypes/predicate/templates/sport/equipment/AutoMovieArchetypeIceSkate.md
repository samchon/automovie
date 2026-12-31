# src/templates/sport/equipment/AutoMovieArchetypeIceSkate.ts#AutoMovieArchetypeIceSkate.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-equipment/declareIceSkatePart.ts#declareIceSkatePart`, composing the lofted rockered hollow-ground `runner`, `edgeLeft`, `edgeRight`, `holderFront`/`holderRear` (with tower finish), extruded `boot` sole (with welt finish), walled `quarter`, `toeCap`, and hinged `ankleShell` child assembly driven by `ankle` over `[0, flex]` via `AutoMovieArchetypePart`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeContact` and `AutoMovieArchetypeFinish`. Exposes `boot`, `blade`, `leftEdge` and `rightEdge` sites with `totalKg`. All parameters, curves and colors pass unchanged to `@automovie/compiler` and `@automovie/geometry` for lofting, extrusion, hinge framing and mass allocation.

- satisfied: true
