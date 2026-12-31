# src/templates/mechanisms/AutoMovieArchetypeGarmentBlock.ts#AutoMovieArchetypeGarmentBlock.bodice

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`bodice` delegates once to `src/internal/templates/garment-block/declareBodiceBlock.ts#declareBodiceBlock`. The helper calls the same directory's `trapezoidBlock` (`src/internal/templates/garment-block/trapezoidBlock.ts`) for the front and back pieces, which invokes public `AutoMovieArchetypeGarmentPiece.trapezoid` (`src/internal/primitives/garment-piece/declareTrapezoid.ts`) with a symbolic waist expression built by `AutoMovieArchetypeGarmentMeasure.formula` and `.sum` over the authored arc and signed ease (`ease: 0` on the inner primitive so symbolic ease stays in the figure expression), and joins the two pieces at both side ports through public `AutoMovieArchetypeGarmentSeam.join`. Authored `grain`, `fabric`, `plies`, `spacing` and `dart` pass unchanged; optional fields are omitted when absent.

No length, arc, ease, waist width, seam length, area or fit is evaluated locally. Geometry garment cutting evaluates figures, drafts panels and sews seams; the compiler owns limits and findings, and physics settles the cut.

- satisfied: true

# src/templates/mechanisms/AutoMovieArchetypeGarmentBlock.ts#AutoMovieArchetypeGarmentBlock.sleeve

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`sleeve` delegates once to `src/internal/templates/garment-block/declareSleeveBlock.ts#declareSleeveBlock`, which delegates once to `src/internal/templates/garment-block/trapezoidBlock.ts#trapezoidBlock` and public `AutoMovieArchetypeGarmentPiece.trapezoid`. The arm measure and signed ease enter symbolically through `AutoMovieArchetypeGarmentMeasure.formula` and `.sum` (`ease: 0` on the inner primitive); `hem`, `length`, `grain`, `allowance`, `dart`, `fabric`, `plies` and `spacing` pass unchanged, with absent optional fields omitted.

No arm circumference, sleeve slope, seam length, ease or fit is solved locally. The geometry garment-cut owner evaluates the symbolic formula and drafts and cuts the panel; the compiler owns limits and findings, and physics settles the cloth.

- satisfied: true

# src/templates/mechanisms/AutoMovieArchetypeGarmentBlock.ts#AutoMovieArchetypeGarmentBlock.trouserLeg

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`trouserLeg` delegates once to `src/internal/templates/garment-block/declareTrouserLegBlock.ts#declareTrouserLegBlock`, which delegates once to `src/internal/templates/garment-block/trapezoidBlock.ts#trapezoidBlock` and public `AutoMovieArchetypeGarmentPiece.trapezoid` with the authored leg measure and signed ease in a symbolic sum (`ease: 0` on the inner primitive). `hem`, `length`, `grain`, `allowance`, `dart`, `fabric`, `plies` and `spacing` pass unchanged, with absent optional fields omitted.

No leg girth, grade, rise, seam length or fit is calculated locally. The geometry garment-cut owner evaluates the figure and cuts the panel; the compiler owns limits and findings, and physics owns cloth response.

- satisfied: true

# src/templates/mechanisms/AutoMovieArchetypeGarmentBlock.ts#AutoMovieArchetypeGarmentBlock.skirtGore

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`skirtGore` delegates once to `src/internal/templates/garment-block/declareSkirtGoreBlock.ts#declareSkirtGoreBlock`, which delegates once to `src/internal/templates/garment-block/trapezoidBlock.ts#trapezoidBlock` and public `AutoMovieArchetypeGarmentPiece.trapezoid`. The authored gore measure and symbolic ease form the waist formula through `AutoMovieArchetypeGarmentMeasure.formula` and `.sum` (`ease: 0` on the inner primitive); `hem`, `length`, `grain`, `allowance`, `dart`, `fabric`, `plies` and `spacing` pass unchanged, with absent optional fields omitted.

No gore flare, hem width, arc length, seam run or fit is computed locally. Geometry garment cutting evaluates the formula and cuts the gore; the compiler owns limits and findings, and physics settles the cloth.

- satisfied: true

# src/templates/mechanisms/AutoMovieArchetypeGarmentBlock.ts#AutoMovieArchetypeGarmentBlock.collar

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`collar` delegates once to `src/internal/templates/garment-block/declareCollarBlock.ts#declareCollarBlock`, which delegates once to `src/internal/templates/garment-block/stripBlock.ts#stripBlock`. That helper calls public `AutoMovieArchetypeGarmentPiece.strip` (`src/internal/primitives/garment-piece/declareStrip.ts`) referencing width figure `${id}.width`, defined via `AutoMovieArchetypeGarmentMeasure.figure`, `.formula` and `.sum` over the neck measure and signed ease. `length`, `allowance`, `grain`, `fabric`, `plies` and `spacing` pass unchanged with absent optional cloth fields omitted, and each of the four edges receives a local default free-edge name overridden by any authored `free` entry.

No neck opening, band curvature, seam length or fit is calculated locally. The geometry garment-cut owner evaluates the width figure and cuts the band; the compiler and physics own limits, findings and cloth behavior.

- satisfied: true

# src/templates/mechanisms/AutoMovieArchetypeGarmentBlock.ts#AutoMovieArchetypeGarmentBlock.hood

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`hood` delegates once to `src/internal/templates/garment-block/declareHoodBlock.ts#declareHoodBlock`, which delegates once to `src/internal/templates/garment-block/trapezoidBlock.ts#trapezoidBlock` and public `AutoMovieArchetypeGarmentPiece.trapezoid`. The head or neck measure and signed ease enter as one symbolic sum (`ease: 0` on the inner primitive); `hem`, `length`, `grain`, `allowance`, `dart`, `fabric`, `plies` and `spacing` pass unchanged, with absent optional fields omitted.

No head girth, hood depth, seam length, opening size or fit is solved locally. Geometry garment cutting evaluates figures and cuts the panel; the compiler owns findings and limits, and physics settles the cloth.

- satisfied: true

# src/templates/mechanisms/AutoMovieArchetypeGarmentBlock.ts#AutoMovieArchetypeGarmentBlock.digitStall

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`digitStall` delegates once to `src/internal/templates/garment-block/declareDigitStallBlock.ts#declareDigitStallBlock`, which delegates once to `src/internal/templates/garment-block/stripBlock.ts#stripBlock`. That helper calls public `AutoMovieArchetypeGarmentPiece.strip` (`src/internal/primitives/garment-piece/declareStrip.ts`) referencing width figure `${id}.width`, defined via `AutoMovieArchetypeGarmentMeasure.figure`, `.formula` and `.sum` over the digit measure and signed ease. `length`, `allowance`, `grain`, `fabric`, `plies` and `spacing` pass unchanged with absent optional cloth fields omitted, and each of the four edges receives a local default free-edge name overridden by any authored `free` entry.

No finger circumference, digit length, ease, taper or fit is evaluated locally. Geometry garment cutting evaluates the figure and cuts the strip; the compiler and physics own limits, findings, carrier fitting and cloth response.

- satisfied: true

# src/templates/mechanisms/AutoMovieArchetypeGarmentBlock.ts#AutoMovieArchetypeGarmentBlock.sock

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`sock` delegates once to `src/internal/templates/garment-block/declareSockBlock.ts#declareSockBlock`. The helper imports only `@automovie/interface`, public `AutoMovieArchetypeGarmentMeasure` (`src/primitives/garment/AutoMovieArchetypeGarmentMeasure.ts`), public `AutoMovieArchetypeGarmentPiece` (`src/primitives/garment/AutoMovieArchetypeGarmentPiece.ts`) and public `AutoMovieArchetypeGarmentSeam` (`src/primitives/garment/AutoMovieArchetypeGarmentSeam.ts`); it calls no other builder's private helper, template or legacy model. It constructs two profile halves through `AutoMovieArchetypeGarmentPiece.panel`, builds all derived symbolic figures (`foot`, `ankle`, `cuff`, `legHeight`, `bandLevel`, `cuffWidth`, `ankleWidth`, `profile.*`, `clear`, and for footed styles `footHeight`, `footCentre`, `heel`, `toe`, `rounds`, `toeStart`, `instep`, `turn`, optional `pouch` and `heelMiddle`) via `AutoMovieArchetypeGarmentMeasure.figure`, `.sum`, `.product` and `.most`, emits authored limits via `AutoMovieArchetypeGarmentMeasure.limit`, and joins the matching profile runs (`back`/`shin` for `footless`, `back` and `front` for `openToe`, full profile for `closed`) through `AutoMovieArchetypeGarmentSeam.join`. Absent optional `id`, `ease`, `profile`, `band`, `pouch`, `grain`, `fabric`, `plies` and `spacing` fields are omitted or left symbolic.

No foot circumference, curve length, pouch arc, ease, seam length or fit is evaluated locally. Geometry garment cutting evaluates all figures and cuts and joins the two halves; the compiler owns limits and findings, and physics settles the sock.

- satisfied: true
