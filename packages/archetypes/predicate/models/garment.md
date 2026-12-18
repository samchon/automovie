# src/models/garment/AutoMovieArchetypePattern.ts#AutoMovieArchetypePattern.draft

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function passes the blocks to `declareBlocks`, which builds an `IAutoMovieGarmentDeclaration` of figures, four-run pieces, darts and limits as data; `AutoMovieCoreGarmentCompiler.cut` computes the values, points, outline, allowances and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the helpers only form declaration data and limits, and the genuine garment-compiler service `cut` performs every computation.

# src/models/garment/AutoMovieArchetypeShirt.ts#AutoMovieArchetypeShirt.draft

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function passes the shirt measures to `declareShirt`, which emits the FreeSewing-derived figures, cap unknowns, solves, seams, closures, passages, limits and piece control points as declaration data; `AutoMovieCoreGarmentCompiler.cut` computes the figures, fitting, points, outline and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: `declareShirt` and its helpers only assemble declaration formulas and cited FreeSewing proportions, and the genuine garment-compiler service `cut` computes them.

# src/models/garment/AutoMovieArchetypeSkirt.ts#AutoMovieArchetypeSkirt.draft

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function passes the skirt draft to `declareSkirt`, which emits the GarmentCode-derived figures, points, curves, darts, unknowns, solve, limits and allowances as declaration data; `AutoMovieCoreGarmentCompiler.cut` computes the adapted figures, fitted values, points, outline and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the declaration helpers only assemble formulas and cited GarmentCode/FreeSewing proportions, and the genuine garment-compiler service `cut` computes them.

# src/models/garment/AutoMovieArchetypeSkirt.ts#AutoMovieArchetypeSkirt.fromSections

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function passes the measured sections to `declareSkirtFromSections`, which builds the skirt declaration from the sections' figures, widths and profile sections; `AutoMovieCoreGarmentCompiler.cut` computes the figures, points, outline and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: `declareSkirtFromSections` and its helpers only assemble declaration formulas and cited FreeSewing proportions, and the genuine garment-compiler service `cut` computes them.

# src/models/garment/AutoMovieArchetypeTrousers.ts#AutoMovieArchetypeTrousers.draft

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function passes the trouser measures to `declareTrousers`, which emits the FreeSewing-derived figures, points, darted waists, solve, seams, passages, limits and allowances as declaration data; `AutoMovieCoreGarmentCompiler.cut` computes the fitted values, points, outline and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the declaration helpers only assemble formulas and cited FreeSewing/GarmentCode proportions, and the genuine garment-compiler service `cut` computes them.

# src/models/garment/AutoMovieArchetypeUnderwear.ts#AutoMovieArchetypeUnderwear.preparePose

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function passes the wearer, measures and chosen garments to `declareUnderwear`, which builds the layer and stretch declarations from FreeSewing-derived blocks, limits and conventions; `AutoMovieCoreGarmentCompiler.layer` computes the cut, placement, coverage, update and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No helper on the call path is an old calculation moved into a compiler or internal folder or hidden behind a helper: the declaration helpers only assemble formulas, cited FreeSewing blocks and declared coverage, and the genuine garment-compiler service `layer` computes the result.
