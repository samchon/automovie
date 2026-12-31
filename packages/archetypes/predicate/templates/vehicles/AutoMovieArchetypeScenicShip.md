# src/templates/vehicles/AutoMovieArchetypeScenicShip.ts#AutoMovieArchetypeScenicShip.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Restored in pure two-layer code (`src/internal/templates/scenicShip/declareScenicShipPart.ts` and `src/templates/vehicles/AutoMovieArchetypeScenicShip.ts`) with full parity to `src/models/vehicles/water/AutoMovieArchetypeScenicShip.ts`, `src/internal/part-templates/water/declareScenicShipPart.ts`, `ship{Hull,House,Oars,Sails,Helm}.ts`, `SCENIC_SHIP_{BUILD,COLORS,FORMS}.ts` and `listShipLaws.ts`: all 3 named kinds (`oared`, `squareSail`, `wheelhouse`) plus `"own"` custom form, hydrostatic displacement law (`keelWidth` from `mass` or `mass` from `keelWidth`), 5-station lofted hull bottom/topsides, edge rails with port boarding gap, `top`/`boarding`/`aftTop`/`helm` deck sites, wheelhouse with glazed front and side sills/pillars, masts/yards/parabolic billowing lofted sails with `head`/`clewPort`/`clewStarboard` sites, rowing benches and sweeping oars, steering oar + tiller (`oared`) or pedestal + spoked `helmWheel` + `rudderStroke` table coupling (`wheel`/`house`), `mirrorSides` symmetry, and `counts.spokes`. No `models/` or `internal/part-templates/` imports, no legacy wrappers, and no type assertions.

- satisfied: true
