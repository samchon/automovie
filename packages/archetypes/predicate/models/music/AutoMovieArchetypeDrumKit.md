# src/models/music/AutoMovieArchetypeDrumKit.ts#AutoMovieArchetypeDrumKit.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A right-handed kit is declared as one model: four drums, a hi-hat pair, a ride and a crash cymbal, a throne and two pedals. The beater and the hi-hat's rod each follow their pedal by a declared relation, so the compiler moves them. Ride and crash are rigid on their stands in `drum-kit/declareCymbal.ts`, where a struck cymbal tips on its felt; a hinge at the felt replaces the fixed part.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The author gives every drum's size and the place of each drum, cymbal and the throne. The two pedals take their places from the beater's axle and the hi-hat's column. `createDrumKitArchetype.ts` fixes, as shares no author can set, the beater's axle at 0.175 and its rod at 0.345 of the bass drum's diameter, its gearing of 3.5, the bell and bow of a cymbal, the hoops and the pedal frames. The repair for these is an input for each that differs between kits. The last constraint of its `draw` lets a pedal go down at most 12 degrees, an authored limit for which no source was found; a measured pedal stroke replaces it. The eleven constraints before it keep some pieces apart by sums of these measures, because a declaration cannot yet state that parts stay clear of one another. Such a sum looks along one axis only: a snare drum placed 0.1 m aside and 0.55 m back is accepted, although its stand then passes through the throne's. These sums belong to this model alone and leave when the compiler refuses the same sizes for any model.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The drum cases press the kick pedal, close the hi-hat with its rod going down, and measure that each pair of the reference kit's pieces stands clear. Each of the twelve constraints has a refused size, and the unit test refuses a pedal at the floor and a floor tom that reaches the bass drum. The list of pieces in `drumKitCases.ts` leaves out the columns of the stands, and only the reference kit is accepted; whole pieces and a second kit close the gap.

- satisfied: false
