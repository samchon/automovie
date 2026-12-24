# src/models/props/equipment/AutoMovieArchetypeStageSpongeRammer.ts#AutoMovieArchetypeStageSpongeRammer.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

One ash staff carries a necked rammer head at its foot and a woollen sponge at its top, each with its own working face. The compiler shares the remaining weight over the staff and the wooden heads by their volumes and the declared densities of the woods.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The wool's own weight and the heads' sizes are named figures from the drill manual, and an author's own take their place. The neck takes a quarter of the rammer head by authored choice. The block under the wool is declared unseen inside the sponge so that its weight counts; the wool does not soak up water or compress.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

It has its drill-book length, weight and staff thickness, and every part weighs more than nothing. `AutoMovieArchetypeStageSpongeRammer.test.ts` measures both heads at two sets of sizes and reports heads that leave no staff and a neck thicker than its head. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false
