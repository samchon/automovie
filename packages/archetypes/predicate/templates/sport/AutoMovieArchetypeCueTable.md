# src/templates/sport/AutoMovieArchetypeCueTable.ts#AutoMovieArchetypeCueTable.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeCueTable.part` delegates once to `src/internal/templates/cue-table/declareCueTablePart.ts#declareCueTablePart`. The public file imports only `@automovie/interface` and its own helper. The helper composes `AutoMovieArchetypePart`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure` and `AutoMovieArchetypeFinish` declarations for the bored cabinet extrusion, bed, rails, pocket bags, site frames and one `mirrorSides` symmetry. Local `mul`/`add`/`sub` aliases only forward public `AutoMovieArchetypeMeasure` product, sum and difference expressions; no geometry, mass, placement or fit is evaluated or repaired locally. Authored sizes, colors, shares and faulty values pass unchanged to the compiler and Geometry.

- satisfied: true
