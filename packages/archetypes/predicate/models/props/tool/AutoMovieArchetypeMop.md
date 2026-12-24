# src/models/props/tool/AutoMovieArchetypeMop.ts#AutoMovieArchetypeMop.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A flat pad hangs on a cross under a long shaft. Two hinges through the cross, about the pad's width and about its depth, let the pad lie flat while the shaft leans. The compiler poses the pad with its wiping face and shares the weight by volume and density.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The author measures the pad's width, the shaft, the hand heights and the mass. The pad is 30 mm high and 120 mm deep and turns 80 degrees either way where the author states nothing else; these are authored sizes. The cross and its foot follow the shaft's thickness by fixed shares. The mop takes up no water.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The pad rests on the ground with its face down, the mop reaches its stated length, and the upper hand holds at least ten centimetres above the lower. `AutoMovieArchetypeMop.test.ts` turns the pad about both hinges to either end at two sets of sizes, with the shaft standing still, and reports a hand on the joint. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false
