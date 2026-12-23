# src/models/props/household/AutoMovieArchetypeTissue.ts#AutoMovieArchetypeTissue.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The tissue is one flat piece with a pinch and a face. Given a measured paper it is a limp sheet held at the pinch, which the compiler hangs; without one it lies stiff.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Length, width, thickness and mass are all required and go straight into the sheet and its weight.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A test covers the whole upper side with the face and pinches through the middle. Another takes three sizes and weights, and `limpProps.test.ts` finds the sheet only where its paper is given; those two have not run.

- satisfied: false
