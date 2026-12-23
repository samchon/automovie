# src/models/music/AutoMovieArchetypeDrumKit.ts#AutoMovieArchetypeDrumKit.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A right-handed kit is declared as one model: four drums, a hi-hat pair, a ride and a crash cymbal, a throne and two pedals. The beater and the hi-hat's rod each follow their pedal by a declared relation, so the compiler moves them.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The author gives every drum's diameter and depth and the place of every piece on the floor. Column heights, hoops and pedal frames are shares of those sizes, and the beater's gearing is an authored constant. Twelve constraints keep some pieces apart by sums of these measures, because a declaration cannot yet state that parts stay clear of one another. Such a sum looks along one axis only: a snare drum placed 0.1 m aside and 0.55 m back is accepted, although its stand then passes through the throne's.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The drum cases press the kick pedal, close the hi-hat with its rod going down, and measure that each pair of the reference kit's pieces stands clear. Each of the twelve constraints has a refused size, and the unit test refuses a pedal at the floor and a floor tom that reaches the bass drum.

- satisfied: true
