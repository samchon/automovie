# src/models/sport/equipment/AutoMovieArchetypeSnowboard.ts#AutoMovieArchetypeSnowboard.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A deck runs through seven cross-sections, narrowest at the waist and turned up at both ends. Each foot has a pad, a highback behind the heel and a strap over the instep that swings open on a hinge. The rider faces the board's left, or its right when goofy, and the highbacks change sides with them.

What is missing: the deck is stiff, so it neither bends into a turn nor springs off its tail. The part `deck` in `declareSnowboard.ts` needs a board that yields.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Length, waist and the spacing of the bindings are one listed board's unless the author gives others, and every measure of deck, pad, highback and strap is a dimension of the board.

What is hidden: `halfway` in `declareSnowboard.ts` works out a point of the sidecut as three quarters of the waist and a quarter of the hips, which is the middle of a parabola. A smooth curve through named sections in the engine's loft replaces it. One row in `createSnowboardArchetype.ts` keeps both pads between the turned-up ends by a sum of sizes, until a relation reads one flat stretch of a bent body. Named relations keep the pads apart, and each strap clear of its highback, closed and open.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The listed board's case measures 1.54 m from tip to tail, a base resting on the floor and a highback on the heel side. A goofy board of an author's sizes is measured along and across, with its bindings the stated distance apart and its highbacks on the other side. The opened strap leaves the whole pad free. Five boards whose bindings find no room are reported, each for its own reason.

What is unproven: `glidingCases.ts` has not run since the straps came in; a run that passes repairs this section.

- satisfied: false
