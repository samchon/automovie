# src/templates/sport/field/AutoMovieArchetypePoolEdge.ts#AutoMovieArchetypePoolEdge.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-field/declarePoolEdgePart.ts#declarePoolEdgePart`, declaring `wall` (with `sheetY` finish), `restLedge` and optional starting-platform `pedestal`, `top` (with `treadY` finish, base port `[0, halfSlab, 0]` and frame tilted about X by the authored `slope`) and `backstrokeGrip` via `src/internal/templates/sport-field/buildAssembly.ts#buildAssembly`. Sites `top`, `deckFace`, `wall`, `edge`, `water`, `restEdge` and `backstrokeGrip` attach to `frame`, while `platform` and `face` attach directly to the tilted `top` leaf so they rotate with `slope`. All dimensions, slope angles, materials and colors pass unchanged as `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeLocalFrame` and `AutoMovieArchetypeContact` declarations to `@automovie/compiler` and `@automovie/geometry` for placement, surface normals and mass allocation.

- satisfied: true
