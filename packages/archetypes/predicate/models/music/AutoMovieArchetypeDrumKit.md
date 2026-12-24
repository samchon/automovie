# src/models/music/AutoMovieArchetypeDrumKit.ts#AutoMovieArchetypeDrumKit.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A right-handed kit is declared as one model: four drums, a hi-hat pair, a ride and a crash cymbal, a throne and two pedals. The beater and the hi-hat's rod each follow their pedal by a declared relation, so the compiler moves them. Ride and crash tip on their felts either way. A tipped cymbal does not come level by itself, because no joint returns to rest; `createDrumKitArchetype.ts` marks the place.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The author gives every drum's size and the place of each drum, cymbal and the throne. The two pedals take their places from the beater's axle and the hi-hat's column. Beater, cymbals, hoops, pedals, legs and spurs are inputs of the build with authored defaults. A relation keeps each whole piece clear of every other, at rest and with its pedal or cymbal moved. Six constraints in `createDrumKitArchetype.ts` keep a piece's own parts in order and the pedals over the floor by sums that are particular to this model, and leave when a general check reports the same sizes. The last of them lets a pedal go down at most 12 degrees, an authored limit for which no source was found; a measured pedal stroke replaces it.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The drum cases press the kick pedal, close the hi-hat with its rod going down, and measure that each pair of the reference kit's pieces stands clear. Each of the six constraints has a reported size, and pieces that would meet are reported, among them a snare stand in the throne's. The unit test reports a pedal at the floor and a floor tom that reaches the bass drum. The faults by relation, the tipped cymbals and a smaller kit have not run yet.

- satisfied: false
