# src/models/animals/equine/AutoMovieArchetypeLungeWhip.ts#AutoMovieArchetypeLungeWhip.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A handle and a stock are two struts end to end, and one round grip faces the hand at the handle's front. The whip has no dimensions to vary.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Handle, stock, shaft length and mass are fixed authored values. The only arithmetic turns the handle's radius into the grip's aperture.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `lungeWhip.test.ts` finds the grip at the middle of the handle's front with its line up the shaft, joins the stock to the handle without a gap, and compares two builds.

- satisfied: true
