# src/models/music/AutoMovieArchetypeDrumKit.ts#AutoMovieArchetypeDrumKit.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A right-handed kit is declared as one model: four drums, a hi-hat pair, a ride and a crash cymbal, a throne and two pedals. The beater and the hi-hat's rod each follow their pedal by a declared relation, so the compiler moves them.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The author gives every drum's size and the place of each drum, cymbal and the throne. The two pedals take their places from the beater's axle and the hi-hat's column. `createDrumKitArchetype.ts` fixes, as shares no author can set, the beater's axle at 0.175 and its rod at 0.345 of the bass drum's diameter, its gearing of 3.5, the bell and bow of a cymbal, the hoops and the pedal frames. The repair for these is an input for each that differs between kits. Nothing in `createDrumKitArchetype.ts` states either that two pieces keep clear of one another, so a snare drum placed 0.1 m aside and 0.55 m back is accepted, although its stand then passes through the throne's. The repair is a declared relation that keeps parts clear of one another, which the SDK does not have yet.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The drum cases press the kick pedal, close the hi-hat with its rod going down, and measure that each pair of the reference kit's pieces stands clear. The unit test accepts a low pedal that travels little.

- satisfied: true
