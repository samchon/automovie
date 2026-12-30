# src/models/garment/AutoMovieArchetypeSkirt.ts#AutoMovieArchetypeSkirt.draft

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The draft declares the front, back, conditional darts, pockets and optional side closure.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The compiler fits the waist curves and evaluates the pocket and dart limits.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`AutoMovieArchetypeSkirt.test.ts` covers the SDK contract. The skirt, pocket and dart suites check finished arcs, free rims, zip stops, pocket sites and ordered findings.

A direct caller is `src/models/garment/AutoMovieArchetypeSkirt.test.ts#cuts the measures the refusals below change`.

`declareSkirt` left the opposite side sewn while the zipper opened the left side on `018df2b6652` with local changes. The tilted hem case exposed a reversal on the back panel. `skirtPoints` used the chart direction for the drop even though the back faces the other way. It now uses the wearer's side. The skirt, dart waist and pocket suites passed on `211fd058ed8` with working changes, including the hem endpoints and matching side lengths at 0°, 4° and −3°. Archetypes still needs the complete garment suite on the revised sources.

- satisfied: false

# src/models/garment/AutoMovieArchetypeSkirt.ts#AutoMovieArchetypeSkirt.fromSections

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Each quarter refers to its own measured arcs, ease and profile levels.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The compiler evaluates the named sections, widths and drop before constructing the panels.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`AutoMovieArchetypeSkirt.test.ts` covers the SDK contract. The section cases measure hip width at the side seam and check findings for invalid centres and ease.

A direct caller is `src/models/garment/AutoMovieArchetypeSkirt.test.ts#cuts the measures the refusals below change`.

The local controls at `018df2b6652` with working changes included `lets a wider section below the waist govern the hip` and the finding for ease consuming a quarter arc. Both passed. Archetypes needs the full suite for `declareSkirtFromSections` and the measured sections it reads.

- satisfied: false

# src/models/garment/AutoMovieArchetypeSkirt.ts#AutoMovieArchetypeSkirt.block

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The four waist ports follow the two skirt panels. The attached cut leaves the waist for sewing and keeps the zip below the seam.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Each port names the conditional stitch runs on either side of the dart. The compiler selects the active runs and closes the dart.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`AutoMovieArchetypeSkirt.test.ts` covers the SDK contract. The scoped waistband case sews four strips to a skirt with and without dart intake on adjacent quarters. It checks the separate hem, waistband and zip rims, the remaining support and the slider stops.

A direct caller is `src/models/garment/AutoMovieArchetypeSkirt.test.ts#joins a scoped skirt to a separate waistband while leaving its side zip free`.

The separate waistband joined the four scoped ports produced by `skirtPanels` while the side zipper stayed free. The scoped join passed at `018df2b6652` with local changes. Archetypes needs a complete run with the current sewing and site readers.

- satisfied: false
