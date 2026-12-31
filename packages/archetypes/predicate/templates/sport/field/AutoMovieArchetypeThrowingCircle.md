# src/templates/sport/field/AutoMovieArchetypeThrowingCircle.ts#AutoMovieArchetypeThrowingCircle.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-field/declareThrowingCirclePart.ts#declareThrowingCirclePart`, binding authored dimensions under a native `IAutoMovieModelDraw` (`throwingCircle`) declaring `halfWidth`, `arcReach`, `halfSector` and `arcEnd` for javelin runways or `halfSector`, `sectorNear`, `stopEnd` and `stopChord` for throwing circles. Runways emit a curved `extrusion` slab, annular `arc` tube (`SPORT_FIELD_DRAWINGS.annularPlate`), edge/end lines, sector lines and `arc` pad/port; circles emit a `circle` tube, `rim` tube (`SPORT_FIELD_DRAWINGS.easedRing`), side/sector lines, optional curved `stopBoard` extrusion and `stopFoot` box (`SPORT_FIELD_DRAWINGS.sheetY`), and `circle` pad/port via `src/internal/templates/sport-field/buildAssembly.ts#buildAssembly`. All law evaluation, geometry, mass allocation and findings stay with the compiler and its geometry and physics owners.

- satisfied: true
