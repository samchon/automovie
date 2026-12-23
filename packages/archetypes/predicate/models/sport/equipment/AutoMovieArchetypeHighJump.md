# src/models/sport/equipment/AutoMovieArchetypeHighJump.ts#AutoMovieArchetypeHighJump.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Two uprights hold a crossbar for the high jump; the pole vault adds arms that reach out to the bar and the sunken box the pole is planted in. Bar and standards are one body, so a touched bar does not fall here. Repair: declare the crossbar as a model of its own that rests on the uprights' supports, in `declareHighJump.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The author sets the bar's height, span and thickness, the uprights' build and every density. The box's floor, stop board and two sides are hulls of the rule's own corners, and the compiler finds the stop board's foot from the floor's length along its slope and the depth. The rule's tolerance gives each box dimension its range. The arms are a quarter of the upright through and lie a quarter under the bar in `declareHighJump.ts`, shares that no author can change. Repair: declare the arm's thickness as a dimension.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

One case measures a four metre bar two metres up with an end on each standard. The vault's cases measure the pegs apart, the bar's set-back, standards clear of its ends, the planting point under the runway and the box's width at its front, its foot and its top edge, with both sides closed. A box 0.375 m wide at its foot is refused, and so is a high jump with a box. The new cases in `highJumpCases.ts` were written and not run, and none reads the mass. Repair: read the mass there and run the suite.

- satisfied: false
