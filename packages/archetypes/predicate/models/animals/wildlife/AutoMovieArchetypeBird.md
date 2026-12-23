# src/models/animals/wildlife/AutoMovieArchetypeBird.ts#AutoMovieArchetypeBird.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A standing pigeon is declared with two hinged wings of two panels each and two legs of three ball joints, all sized by expressions over the length and the span. `stands` leaves the height at which its toes meet the floor to the compiler.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Measured bone lengths are divided by the middle of the length band so that they scale with the bird, and the wing's chord is the span over a measured aspect ratio. Trunk, neck, head and tail are authored shares of the length. Mass is drawn from its own band and distributed by the compiler.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `birdModel.test.ts` measures the wing and leg bones against the published lengths, puts the toes on the floor, tries each wing joint inside and outside its travel, and asks that a positive shoulder travel raises the wing and a positive wrist travel sweeps the hand back. The shared family sweep builds both ends of each band.

- satisfied: true
