# src/models/vehicles/rail/AutoMovieArchetypeRailCarriage.ts#AutoMovieArchetypeRailCarriage.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A metro middle car opens three pairs of sliding leaves on each side, with double seats beside an aisle and an open gangway at both ends. Trucks and wheels are fixed under it, and it has no driver's cab. Straps with a stop button are optional.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Seat height is the one dimension left to the author or the seed. Length, door spacing, gauge and mass are the reference car's figures, and window bays repeat from one declaration per stretch of wall.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A case finds the seat 0.44 m over the aisle as authored, and two more hang and swing the straps and press the button. The unit test draws 17 to 19 in seats from three seeds and reports 16 in, 0.5 m and none. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false

# src/models/vehicles/rail/AutoMovieArchetypeRailCarriage.ts#AutoMovieArchetypeRailCarriage.createPlatform

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

One car's length of platform is a yellow edge strip and a deck, both solid down to rail level. It offers the surface to stand on and the edge toward the train.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its height is the carriage's floor and its edge stands 75 mm off the car's side. Concrete density is stated in place of a mass, which the compiler integrates.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The unit test weighs the 11 ft by 75 ft slab at 2400 kg per cubic metre of its volume. A case finds the edge strip 75 mm off the plane of the carriage's side and the deck against the strip. No test stands the car and the platform together.

- satisfied: false
