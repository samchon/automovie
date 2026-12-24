# src/models/garment/AutoMovieArchetypeTrousers.ts#AutoMovieArchetypeTrousers.draft

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Four quarters are declared with inseams, outseams, two centre seams and a waistband cut on at the top. By choice the front's centre seam opens in a fly that the dressing fastens. The author states whether the front and the back pair of pockets are there.

A pocket is a place on whole cloth, without a slit or a bag (`src/internal/garment-trousers/trouserPockets.ts`). It waits for the compiler to cut a slit inside a piece.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The declaration names the unknowns of a published trouser block and the lengths that must agree: centre seams with the wearer's, front seams with back seams, and waists with their arcs. Each fork is what the eased thigh leaves beyond the two quarter seats. The compiler solves the tilt and the corner of the waist and the turns of the legs.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/models/garment/AutoMovieArchetypeTrousers.test.ts` cuts pairs with equal legs and with either leg longer. It refuses a negative inseam, a dart below the seat and a seat narrower than the waist, reads which hand sites remain as pockets are left out, and opens a fly whose teeth meet.

The fly is written and not run.

- satisfied: false
