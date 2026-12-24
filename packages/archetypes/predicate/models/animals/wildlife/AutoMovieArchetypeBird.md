# src/models/animals/wildlife/AutoMovieArchetypeBird.ts#AutoMovieArchetypeBird.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A standing pigeon is declared with two hinged wings of two panels each and two legs of three ball joints, all sized by expressions over the length and the span. Every axis of the legs has a stated end: the knee and the hock take the travel measured on guineafowl, the hock does not bend sideways and the toes only flex. The body hides the femur, so one joint stands for hip and knee, and it takes the knee's flexion and twist and the hip's sideways travel. The ends are three intervals and not the measured envelope, in which they narrow one another. `stands` leaves the height at which its toes meet the floor to the compiler.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The bones are measured lengths of a bird of the build's `boneLength` and scale with the length drawn, and the wing's chord is the span over a measured aspect ratio. Trunk, neck, head and tail are authored shares of the length, and where rest lies within the leg's travel is authored too. Each of them, and every colour, is an input of `build`. The mass is drawn from its own band and distributed by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `birdModel.test.ts` measures the wing and leg bones against the published lengths, puts the toes on the floor, tries each wing joint inside and outside its travel, and asks that a positive shoulder travel raises the wing and a positive wrist travel sweeps the hand back. The leg cases straighten a hock to its end, where the leg measures both bones, and report a hock past it or sideways, toes sideways or twisted and a knee twisted beyond its half. A specimen is a bird of an author's own sizes. The leg cases and the specimen are written and have not run.

- satisfied: false
