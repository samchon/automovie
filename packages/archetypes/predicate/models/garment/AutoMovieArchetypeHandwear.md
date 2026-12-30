# src/models/garment/AutoMovieArchetypeHandwear.ts#AutoMovieArchetypeHandwear.draft

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The cut joins a thumb and individual fingers or a shared pouch to the palm and back.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

`src/internal/garment-handwear/declareHandwear.ts` gives each digit a rise unknown. Its two diamonds share that rise, and the fitting equates the folded edge length to the stall seam. The drafting engine closes the diamond. A gusset outside the open interval from zero to the seam length gets a range finding.

`src/models/garment/AutoMovieArchetypeHandwear.test.ts#fits each diamond to its own stall and refuses a gusset as wide as the seam` compares each solved rise with its own seam length. The case passed on `018df2b6652` with working changes for 9, 24 and 52 mm gussets on a 55 mm thumb seam and refused a 55 mm gusset. Archetypes must confirm this fitting in a full suite that includes the new declaration.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/internal/garment-handwear/declareHandwear.ts` joins two faces at each side of the wrist and at the two sides of each open stall. Without an interior station on either face a coarse cut could collapse to a line. On `ffe96c6b36b` with the regression case, the left wrist had just particles 8 and 0. Both faces now carry a midpoint on the wrist and each open tip.

`src/models/garment/AutoMovieArchetypeHandwear.test.ts#keeps both faces of each free rim wide enough to turn around the hand or digit` checks six girths and at least four distinct particles per opening on either hand with omitted and 40 mm spacing. The case `holds only the wrist and wraps each open stall once around its own finger on two hand forms` checks the held particles and measures the angle traversed around each axis after wrapping at two sizes. This tests initial placement on declared sections. It leaves support after release on a moving wearer unverified. All five Handwear cases passed locally on `018df2b6652` with working changes. Archetypes needs the full suite on this revision of the cut.

- satisfied: false
