# src/templates/vehicles/AutoMovieArchetypeScenicShip.ts#AutoMovieArchetypeScenicShip.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Restored in pure two-layer code (`src/internal/templates/scenicShip/declareScenicShipPart.ts` and `src/templates/vehicles/AutoMovieArchetypeScenicShip.ts`) with `SCENIC_SHIP_{BUILD,COLORS,FORMS}.ts` and its private ship helpers: all 3 named kinds (`oared`, `squareSail`, `wheelhouse`) plus `"own"` custom form, all 64 `SCENIC_SHIP_UNITS`, `choices.kind` draw with `buildLaws` hydrostatic displacement (`keelWidth` from `mass` or `mass` from `keelWidth`), `buildConstraints`, 5-station lofted hull bottom/topsides, edge rails with port boarding gap and `post-*` stanchions, `top`/`boarding`/`aftTop`/`helm` deck sites, wheelhouse with glazed front and side sills/pillars, masts/yards/parabolic billowing lofted sails (or flat `box` sail leaves carrying `IAutoMoviePartLeaf.yields` when `sheet` is supplied) with `head`/`clewPort`/`clewStarboard` sites, rowing benches, oarlocks (`lock-*-{shank,saddle,horn-0,horn-1}-*`), articulated sweeping and dipping oars (`oarSweep-*` -> `oarDip-*` with exact resting dip and blade-clearance lift angles), `relations` (`apart` on lock saddles vs `hull-topsides` and oars vs rails), steering oar + `tiller-bar`/`tiller-grip` (`oared`) or pedestal + spoked `helmWheel` + `rudderStroke` table coupling (`wheel`/`house`), `mirrorSides` symmetry, and `counts.spokes`. No `models/` or `internal/part-templates/` imports, no legacy wrappers, and no type assertions.

Post spacing uses an integer loop and sail taper uses symbolic `AutoMovieArchetypeMeasure.power`/`difference`; `src/internal/templates/scenicShip/declareScenicShipPart.ts` has no host `Math` calls.

- satisfied: true
