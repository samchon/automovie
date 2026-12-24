# src/models/props/tool/AutoMovieArchetypeBroom.ts#AutoMovieArchetypeBroom.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A broom is a wooden block on bristles under a round shaft with two holds at heights the author measures. The compiler builds the solids, repeats the tufts along the block, shares the weight between wood and bristles by volume and density, and checks that the hands stay on the clear shaft.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Length, head width, shaft, hand heights and mass are given in the scene. The head is 80 mm high and 50 mm deep, and the bristles are 65 parts in a hundred of its height, where the author states nothing else; these are authored sizes. The bristles sink by the readings an author states and are stiff without them. They neither splay nor lean back when dragged: the compiler has no part that bends sideways under friction, and the source marks the place.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The bristles stand on the ground and sweep with their whole underside, and the hands hold the shaft one above the other between the head and the end. Hands that swap places or leave the clear shaft are reported. `AutoMovieArchetypeBroom.test.ts` measures the block, its bristles and each row of tufts at the reference sizes and at an author's, reads the stated squeeze back and reports bristles without a block. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false
