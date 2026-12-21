# src/models/garment/AutoMovieArchetypePattern.ts#AutoMovieArchetypePattern.draft

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Method `draft` returns the block declaration from `declareBlocks`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The public function passes the blocks in input order. It returns the piece specifications and limits without evaluating the cut.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Test file `AutoMovieArchetypePattern.test.ts` expects cut dimensions, allowances and refusals. The declaration alone cannot establish those results.

# src/models/garment/AutoMovieArchetypeShirt.ts#AutoMovieArchetypeShirt.draft

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Method `draft` returns the shirt declaration from `declareShirt`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Named trunk sections select each quarter separately. The declaration describes sleeve cap unknowns, seams, closures and limits. The public function performs no fit.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Test file `AutoMovieArchetypeShirt.test.ts` expects a cut and findings for invalid measures. Those checks require evaluation of the declaration.

# src/models/garment/AutoMovieArchetypeSkirt.ts#AutoMovieArchetypeSkirt.draft

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Method `draft` returns the panel declaration from `declareSkirt`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The declaration records the quarters, dart conditions, curves and allowances. The public function performs no dart solve.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Test file `garmentWear.test.ts` checks the front and back panels, the four waist arcs and the spacing. These checks do not measure stretch.

# src/models/garment/AutoMovieArchetypeSkirt.ts#AutoMovieArchetypeSkirt.fromSections

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Method `fromSections` returns the declaration from `declareSkirtFromSections`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Named sections supply four arc references and a vertical centre reference. The compiler resolves the waist, hip and profile heights in one wearer frame. A standalone draft can specify its own measurements.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Test files `AutoMovieArchetypeSkirt.test.ts` and `garmentDartWaist.test.ts` require evaluated section findings and waist dimensions.

# src/models/garment/AutoMovieArchetypeTrousers.ts#AutoMovieArchetypeTrousers.draft

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Method `draft` returns the four-quarter declaration from `declareTrousers`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The public function passes through the declared waist, seat, seam and passage constraints without solving them.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Test file `garmentWear.test.ts` checks the four quarters, waist arcs and back darts at two spacings. A wear result is still required to measure waist placement.

# src/models/garment/AutoMovieArchetypeUnderwear.ts#AutoMovieArchetypeUnderwear.draft

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Method `draft` returns the stretch set from `declareUnderwear`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

A named girth is a sum of the four section arcs. The declaration places the chosen lower layer before the upper one and carries support and coverage requirements. It receives no skin vertices.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Test file `AutoMovieArchetypeUnderwear.test.ts` expects fitted layers and input refusals. Coverage and fit require a wearer and evaluation of the stretch set.
