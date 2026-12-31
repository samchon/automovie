# src/templates/AutoMovieArchetypeGarmentBlock.ts#AutoMovieArchetypeGarmentBlock.bodice

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`bodice` delegates once to `src/internal/templates/garment-block/declareBodiceBlock.ts#declareBodiceBlock`. The helper builds front and back pieces through the same directory's `trapezoidBlock` helper, which calls public `AutoMovieArchetypeGarmentPiece.trapezoid` with a waist formula from `AutoMovieArchetypeGarmentMeasure.sum` over the authored symbolic front/back measures and signed ease, and joins the two pieces at both side ports through public `AutoMovieArchetypeGarmentSeam.join`. Pieces receive authored fabric, plies and spacing unchanged; figures and limits come from the public primitive plus the authored formula.

No length, arc, ease, waist width, seam length, area or fit is evaluated here. Geometry garment cutting evaluates figures, drafts panels and sews seams; the compiler and physics settle the cut. `src/templates/garmentBlock.test.ts` checks symbolic bodice figures, seams, limits, all seven block cuts and a missing wearer section finding; the cases are written but not run in this revision.

# src/templates/AutoMovieArchetypeGarmentBlock.ts#AutoMovieArchetypeGarmentBlock.sleeve

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`sleeve` delegates once to `src/internal/templates/garment-block/declareSleeveBlock.ts#declareSleeveBlock`, which calls the same directory's `trapezoidBlock` helper and public `AutoMovieArchetypeGarmentPiece.trapezoid`. The arm measure and signed ease enter symbolically through `AutoMovieArchetypeGarmentMeasure.sum`; hem, length, grain, allowance, dart, fabric, plies and spacing pass unchanged into the declaration.

No arm circumference, sleeve slope, seam length, ease or fit is solved locally. The geometry garment-cut owner evaluates the symbolic formula and drafts and cuts the panel; physics settles the cloth. The cut suite in `src/templates/garmentBlock.test.ts` exercises the sleeve block and the symbolic section finding; the cases are written and unrun here.

# src/templates/AutoMovieArchetypeGarmentBlock.ts#AutoMovieArchetypeGarmentBlock.trouserLeg

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`trouserLeg` delegates once to `src/internal/templates/garment-block/declareTrouserLegBlock.ts#declareTrouserLegBlock`, which calls the same directory's `trapezoidBlock` helper and public `AutoMovieArchetypeGarmentPiece.trapezoid` with the authored leg measure and signed ease in a symbolic sum. Counts, lengths, allowance, dart and cloth fields remain authored declaration values.

No leg girth, grade, rise, seam length or fit is calculated here. The geometry garment-cut owner evaluates the figure and cuts the panel; the compiler owns limits and findings, and physics owns cloth response. `src/templates/garmentBlock.test.ts` cuts the trouser leg with the other forms; the case is written but not run here.

# src/templates/AutoMovieArchetypeGarmentBlock.ts#AutoMovieArchetypeGarmentBlock.skirtGore

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`skirtGore` delegates once to `src/internal/templates/garment-block/declareSkirtGoreBlock.ts#declareSkirtGoreBlock`, which calls the same directory's `trapezoidBlock` helper and public `AutoMovieArchetypeGarmentPiece.trapezoid`. The authored gore measure and symbolic ease form the waist formula through `AutoMovieArchetypeGarmentMeasure.sum`; hem, length, grain, allowance and cloth fields pass through untouched.

No gore flare, hem width, arc length, seam run or fit is computed locally. Geometry garment cutting evaluates the formula and cuts the gore; the compiler owns limits and findings. `src/templates/garmentBlock.test.ts` includes the gore in the cut composition check; the case is written but not run here.

# src/templates/AutoMovieArchetypeGarmentBlock.ts#AutoMovieArchetypeGarmentBlock.collar

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`collar` delegates once to `src/internal/templates/garment-block/declareCollarBlock.ts#declareCollarBlock`, which calls the same directory's `stripBlock` helper. That helper builds a public `AutoMovieArchetypeGarmentPiece.strip` with a symbolic width figure from `AutoMovieArchetypeGarmentMeasure.sum` over the neck measure and signed ease, and passes length, allowance, grain, free edges and cloth fields unchanged. No neck opening, band curvature, seam length or fit is calculated.

The geometry garment-cut owner evaluates the width figure and strips the band; the compiler and physics own limits, findings and cloth behavior. `src/templates/garmentBlock.test.ts` cuts the collar with the other forms; the case is written and not run in this revision.

# src/templates/AutoMovieArchetypeGarmentBlock.ts#AutoMovieArchetypeGarmentBlock.hood

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`hood` delegates once to `src/internal/templates/garment-block/declareHoodBlock.ts#declareHoodBlock`, which calls the same directory's `trapezoidBlock` helper and public `AutoMovieArchetypeGarmentPiece.trapezoid`. The head or neck measure and signed ease enter as one symbolic sum; hem, length, grain, allowance, dart and cloth fields pass unchanged.

No head girth, hood depth, seam length, opening size or fit is solved locally. Geometry garment cutting evaluates figures and cuts the panel; the compiler owns findings and limits, and physics settles the cloth. `src/templates/garmentBlock.test.ts` cuts the hood with the other forms; the case is written but not run here.

# src/templates/AutoMovieArchetypeGarmentBlock.ts#AutoMovieArchetypeGarmentBlock.digitStall

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`digitStall` delegates once to `src/internal/templates/garment-block/declareDigitStallBlock.ts#declareDigitStallBlock`, which calls the same directory's `stripBlock` helper. The helper passes the digit measure and signed ease as a symbolic `AutoMovieArchetypeGarmentMeasure.sum` into a width figure for public `AutoMovieArchetypeGarmentPiece.strip`; length, allowance, grain, free edges and cloth fields remain authored values.

No finger circumference, digit length, ease, taper or fit is evaluated locally. Geometry garment cutting evaluates the figure and cuts the strip; the compiler and physics own limits, findings, carrier fitting and cloth response. `src/templates/garmentBlock.test.ts` includes the digit stall in the cut composition check; the case is written but not executed here.
