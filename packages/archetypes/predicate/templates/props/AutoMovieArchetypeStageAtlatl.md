# src/templates/props/AutoMovieArchetypeStageAtlatl.ts#AutoMovieArchetypeStageAtlatl.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeStageAtlatl.part` delegates once to `src/internal/templates/props-equipment/stage-prop-parts/declareStageAtlatlPart.ts` with `params`. `declareStageAtlatlPart` resolves `ownSizes` over `publishedSize` readings of `THROWERS_BANDS.atlatl` (`length`, `width`, `spurSetback`, `gripSetback`) plus `ATLATL_SPUR` (`spurRise`, `spurLength`, `spurWidth`), `thickness` and `mass` (tracking `params.build` as a mass change), merges `params.build` over `STAGE_ATLATL_BUILD` and `params.colors` over `STAGE_ATLATL_COLORS`, and computes `waist`, `spurY` and `halfT` purely with symbolic `MEASURE` expressions. It declares `shaft` (`boxPiece`) and `spur` (`extrusion` tilted `-90` about Y), dressed via `dressPieces` with `PROP_DETAILS.atlatl`, and publishes `grip` and `spur` sites through `declareObjectPart`. All helpers belong to `src/internal/templates/props-equipment/`, `@automovie/interface`, public primitives and public templates without cycles or cross-builder private imports. No local solver, tolerance, random draw or store runs; faulty inputs pass unchanged to the compiler and engine owners, which evaluate geometry, mass and clearance.

- satisfied: true
