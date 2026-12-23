# src/models/props/instrument/AutoMovieArchetypeCamera.ts#AutoMovieArchetypeCamera.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A compact camera is declared as a box, a round grip bar down its right side and a lens barrel, with places for the lens, the rear screen, the grip and the hand that braces the lower edge. All three parts are solid; there is no lens glass, viewfinder or drawn shutter key.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The draw picks one catalogued camera whole, so size and mass always come from the same product. The box is the stated width less the grip bar, and the barrel takes 70 per cent of the height, a stated design share.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `AutoMovieArchetypeCamera.test.ts` reads each body at its maker's size and weight whatever the seed, with the lens in front. It finds the power grip at -X under the shutter place and the brace on the lower +X edge; the shutter has no stated travel to check.

- satisfied: false
