# src/models/sport/field/AutoMovieArchetypeStartingBlock.ts#AutoMovieArchetypeStartingBlock.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A rail stands on pins in the track. Two clamps slide on it, and each holds a tilted plate with a rubber cover at its side; the compiler lowers each plate until its foot meets the rail's top. It reports a clamp that leaves the rail or enters the other one at any pair of ends of the two slides. The tilt is a size, set when the model is made.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Rail, plates and mass come from one of two measured blocks or, for `specimen`, from the author. The rail is half as high as wide and the rear plate leans as the front one until the author states either. Cover, clamps and pins are sizes with authored stand-ins. The tilt is written as an angle and no corner is worked out.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`fieldCases.ts` checks a maker's block with its plates against the sides and top of the rail, the rear one the spacing behind and both faces leaning by the set angle. A block of its author's own sizes keeps them all, leans its plates by two angles, and slides its clamps to the rail's ends and to one another. An overturned plate, an own block without a rail and a maker's block with another rail are reported. The new cases were written and not run. Repair: run the suite.

- satisfied: false
