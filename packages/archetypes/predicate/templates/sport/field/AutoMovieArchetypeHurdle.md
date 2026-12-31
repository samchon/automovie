# src/templates/sport/field/AutoMovieArchetypeHurdle.ts#AutoMovieArchetypeHurdle.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-field/declareHurdlePart.ts#declareHurdlePart`, composing a `AutoMovieArchetypeDraw` block (with World Athletics TR22 bands and limits gated on an explicit `kind`, plus positive-measure limits and rail/edge constraints), a chamfered extruded `bar` (`barEdge`, `SPORT_FIELD_DRAWINGS.hurdleBar`), `crossRail` tube (`SPORT_FIELD_DRAWINGS.bar`), `leftFoot`/`rightFoot` (`tubeZ`), `leftUpright`/`rightUpright` (`cappedPost`) and sliding `leftWeight`/`rightWeight` counterweights (`sheetY`) via `src/internal/templates/sport-field/buildAssembly.ts#buildAssembly` with `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeLocalFrame` and `AutoMovieArchetypeContact.edge`/`grip`. Counterweights use `baseFrame` to remain upright while translating along `-Z` with symmetric limits and non-opposed `mirrorSides` across X. Authored `kind`, `height`, `width`, `footLength`, `postThickness`, `barHeight`, `barDepth`, `barEdge`, `railHeight`, `weightKg`, `weightLength`, `weightHeight`, `weightSetback`, `barKg`, `massKg` and `colors` pass unchanged to the compiler, geometry, physics and kinematics owners.

- satisfied: true
