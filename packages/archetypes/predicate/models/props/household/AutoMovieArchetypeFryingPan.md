# src/models/props/household/AutoMovieArchetypeFryingPan.ts#AutoMovieArchetypeFryingPan.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A hollow skillet is declared with a floor, a sloped wall, a long handle on a bracket and tang and, when asked for, a wire helper loop opposite. The bracket, the root of the tang and the feet of the loop lie where a line cast through the wall leaves it, a query the compiler answers on the finished surface.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No pan was measured, so the nine main dimensions are required and the loop brings its own three. The tang takes 18 per cent of the handle, a stated design share. In `frying-pan/createFryingPanArchetype.ts` the constraints on the bracket's height and on the loop's ends restate by hand where parts meet the wall, and leave once the compiler refuses parts that miss one another.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The cases weigh the pan, measure rim, floor and the climb of the handle, turn the hold's axis across the handle, and check the loop's reach and clear width. The refusals cover a rim inside the floor, a bracket under the floor, a handle shorter than a hand and a loop that misses the wall. One pan is accepted in `fryingPanCases.ts`; a second pan of other sizes closes the gap.

- satisfied: false
