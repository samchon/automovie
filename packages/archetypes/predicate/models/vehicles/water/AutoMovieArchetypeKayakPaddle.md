# src/models/vehicles/water/AutoMovieArchetypeKayakPaddle.ts#AutoMovieArchetypeKayakPaddle.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Two blades in one plane end a straight shaft that both hands hold. It has no ferrule, so the blades cannot be feathered against each other.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Length runs through the range one touring paddle is sold in, with its blade fixed. Hand spacing is the author's.

`createKayakPaddleArchetype.ts` refuses a spacing that puts a hand on a blade, by a sum over the shaft and both blades that is particular to this paddle. The repair is a general check in the compiler that a grip lies wholly on its carrier; the sum stays until it refuses the same spacing.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The 2.4 m case is a named one. A watercraft unit test finds both blade tips outward, the thumbs toward the middle and a drawn length inside the maker's range.

- satisfied: true
