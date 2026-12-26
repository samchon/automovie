# src/models/garment/AutoMovieArchetypeSkirt.ts#AutoMovieArchetypeSkirt.draft

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The draft declares the front, back, conditional darts, pockets and optional side closure.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The compiler fits the waist curves and evaluates the pocket and dart limits.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`AutoMovieArchetypeSkirt.test.ts` covers the SDK contract. The skirt, pocket and dart suites check finished arcs, free rims, zip stops, pocket sites and ordered findings.

- satisfied: true

# src/models/garment/AutoMovieArchetypeSkirt.ts#AutoMovieArchetypeSkirt.fromSections

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Each quarter refers to its own measured arcs, ease and profile levels.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The compiler evaluates the named sections, widths and drop before constructing the panels.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`AutoMovieArchetypeSkirt.test.ts` covers the SDK contract. The section cases measure hip width at the side seam and check findings for invalid centres and ease.

- satisfied: true

# src/models/garment/AutoMovieArchetypeSkirt.ts#AutoMovieArchetypeSkirt.block

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The four waist ports follow the two skirt panels. The attached cut leaves the waist for sewing and keeps the zip below the seam.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Each port names the conditional stitch runs on either side of the dart. The compiler selects the active runs and closes the dart.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`AutoMovieArchetypeSkirt.test.ts` covers the SDK contract. The scoped waistband case sews four strips to a skirt with and without dart intake on adjacent quarters. It checks the separate hem, waistband and zip rims, the remaining support and the slider stops.

- satisfied: true
