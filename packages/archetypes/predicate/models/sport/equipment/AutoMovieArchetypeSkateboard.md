# src/models/sport/equipment/AutoMovieArchetypeSkateboard.ts#AutoMovieArchetypeSkateboard.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A flat deck runs out into a kicked nose and tail. Each truck leans about an axis that rises toward its own end of the board, so a deck leaned to one side turns both axles toward that side, and each of the four wheels spins on its axle. Both feet, the popping foot and the tail's strike have places of their own.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Two listed decks carry width, length and wheelbase whole, or the author states all three. Truck, wheel and plies have the value of one named product each unless the author gives another. How far a kicked end reaches is a projection the compiler evaluates, and the flat middle is what the ends leave. A truck is as wide as the deck less both wheels, so the wheels stand flush with its sides.

What is hidden: seven rows in `createSkateboardArchetype.ts` keep trucks, wheels, corners and foot in their places by sums of sizes written for this board. A relation between named parts, measured on the finished shapes, replaces them.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A case stands a wheel of a listed board on the ground, sets the axles fifteen inches apart and measures the board from nose to tail. A second board of an author's sizes is measured along, across and up to its tail, leaned to the right until both axles steer right, and stood on a wheel turned a quarter. Six boards are refused, among them a listed deck given another width.

What is unproven: `glidingCases.ts` has not run since the ends were kicked and the trucks leaned; a run that passes repairs this section.

- satisfied: false
