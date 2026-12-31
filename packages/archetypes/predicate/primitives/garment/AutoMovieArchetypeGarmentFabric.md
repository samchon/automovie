# src/primitives/garment/AutoMovieArchetypeGarmentFabric.ts#AutoMovieArchetypeGarmentFabric.declare

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`declare` delegates to `declareFabric` in `src/internal/primitives/garment-fabric/declareFabric.ts`, which merges the selected published `FABRIC_PRESETS` row from `src/internal/primitives/garment-fabric/FABRIC_PRESETS.ts` with the authored override fields by object spread. The six preset rows publish specimen densities documented as Wang, O'Brien and Ramamoorthi (2011), Table 1, and estimated thickness, warp, weft, shear, bending, damping and friction values; `FABRIC_SOURCES` in `src/internal/primitives/garment-fabric/FABRIC_SOURCES.ts` records that source and the ESTIMATE status of the non-density rows, and the public `PRESETS` and `SOURCES` constants expose the same tables unchanged. No value is clamped, validated, rounded, converted, fitted or solved here; invalid overrides, nonpositive density or thickness, or missing fields remain for the compiler and engines to report.

The geometry garment-cut owner validates and records the fabric in `packages/geometry/src/internal/garment-cut/cutGarment.ts`, `draftPanel.ts`, `measureGarmentThickness.ts` and `sewPanels.ts`; physics consumes its density, stiffness, bending, damping and friction in `packages/physics/src/internal/garment-wear/` and `garment-carry/`; render consumes the resulting cloth and solids.

`src/primitives/garment/fabric.test.ts` covers `declare` in "keeps the measured yarn and bend properties on one ply without changing its source preset", "weighs a 100 by 200 mm swatch by its own material and plies" and "passes faulty overrides through unchanged for the compiler to report". These cases are written but have not run on this revision; independent review is outstanding.

- satisfied: true
