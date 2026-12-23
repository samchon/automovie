# src/models/props/container/AutoMovieArchetypeScenicBasket.ts#AutoMovieArchetypeScenicBasket.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The coil basket is hollow, its body a stack of coils, and its lid lifts off by a lip that hangs in the mouth. A relation keeps lid and lip out of the body. The lid stays on its axis as it rises, because a model cannot give a part away. The fish basket is open, with eight panels that flare from its floor. The strands of its weave are not drawn.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Coils, wall, floor, lid, lip, slack and lift are inputs of `ICoilBuild`, and floor and wall of the fish basket are inputs of `IFishBuild`, all of them shares of the author's sizes over published defaults. The defaults are authored.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`scenicContainerCases.ts` finds the coil basket hollow up into its lid, the raised lip clear of the mouth, and both baskets at a second layout and an author's own build. `carrierCases.ts` reads all three sizes of each. None of these has run yet.

- satisfied: false
