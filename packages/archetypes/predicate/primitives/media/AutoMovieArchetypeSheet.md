# src/primitives/media/AutoMovieArchetypeSheet.ts#AutoMovieArchetypeSheet.part

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`part` delegates once to `src/internal/primitives/sheet/declareSheetPart.ts#declareSheetPart`, which builds pin ports in `src/internal/primitives/sheet/sheetPinPorts.ts#sheetPinPorts` and emits the leaf through `src/internal/primitives/sheet/sheetLeaf.ts#sheetLeaf`. The public file imports only `@automovie/interface`, its own sheet helpers and `IAutoMovieArchetypeSolid`. `sheetPinPorts` maps a point pin to a facing frame at `[x, y, 0]` with `out` `[0, 0, 1]` and `along` `[1, 0, 0]`, and copies an edge pin's authored `frame` and `edgeRun` into the port; it performs no edge intersection, projection or hold calculation. `sheetLeaf` spreads the authored matter, emits one `extrusion` of the authored outline and thickness, attaches the authored `sheet` yield fabric, `along`, `open` and `source`, and copies an optional drawing. Geometry's part assembly builds the sheet and resolves pin frames, and `@automovie/physics` evaluates the yield response. Authored values, including faulty ones, pass unchanged.

- satisfied: true

# src/primitives/media/AutoMovieArchetypeSheet.ts#AutoMovieArchetypeSheet.loose

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`loose` delegates once to `src/internal/primitives/sheet/declareSheetLoose.ts#declareSheetLoose`, which calls `sheetLeaf` with an empty port map. The authored outline, thickness, matter, fabric, `along`, `open`, `source` and optional drawing reach the same leaf without a hold, so the compiler emits no pin ports. No geometry, mass, placement or simulation is computed in the builder, and no value is repaired or defaulted.

- satisfied: true
