# src/templates/props/AutoMovieArchetypeSwimFin.ts#AutoMovieArchetypeSwimFin.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeSwimFin.part` delegates once to `src/internal/templates/props-equipment/wearable-geometry/declareSwimFinPart.ts` with `params` and `REFERENCE`. `declareSwimFinPart` resolves `ownSizes` over `reference` (tracking `params.roofLength` and `params.counterHeight` as mass changes), merges `params.colors` over `SWIM_FIN_COLORS`, and computes pocket and blade offsets purely with symbolic `MEASURE` expressions. It declares `sole`, `toe`, `counter`, `left-side`, `right-side`, `roof` and `blade` (`boxPiece`, attaching `yields: { type: "sheet", along: "z", ...params.sheet }` to `blade` only when `params.sheet !== undefined`, plus the `blade` site), dressed via `dressPieces` with `FITTING_DETAILS.swimFin`, and publishes `root`, `wear` and `mouth` through `declareObjectPart`. All helpers reside inside `src/internal/templates/props-equipment/`, `@automovie/interface`, public primitives and public templates without cycles or cross-builder private imports. Optional sheet yield is omitted when absent; no local solver, tolerance, random draw or store runs. Faulty inputs pass unchanged to the compiler and engine owners, which evaluate geometry, mass, drape and clearance.

- satisfied: true
