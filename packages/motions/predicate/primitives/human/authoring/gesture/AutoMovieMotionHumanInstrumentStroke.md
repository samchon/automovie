# src/primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke.ts#AutoMovieMotionHumanInstrumentStroke.beatFigure

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The ictuses, bars and tempo give a clock of beats and a rebounding trace for whichever hand holds the baton. The curve between two beats and the arm are the compiler's. Every bar is laid out as phases of its own; the `@todo` there waits for a bar that is stated once and played on each cue.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Bars are written out by a loop as repeated ictuses. Inward is mirrored for the left hand, and the seconds of a beat are not divided out of the tempo.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The suite films a bar of two ictuses for either hand of two bodies, twice each. The baton's tip has to be higher and further inward at the first, the two places have to lie the stated size apart for two sizes, a slower tempo has to space the beats wider, and a figure past the arm is refused. In the left hand the case stays red: a prop held at entry lies there with its shaft turned back along the forearm, and the engine offers no hold that chooses the way.

- satisfied: false

# src/primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke.ts#AutoMovieMotionHumanInstrumentStroke.bowHair

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Hair, string, sounding point and direction are named with a tilt and a travel. The bow's lane and the arm that keeps to it are solved.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The two ends of the hair are site names of the bow, and nothing is measured between them.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Down and up bows are played on two bodies, twice each, with the violin under the chin of each. The hair that has crossed the string must be the hair the stroke asks for, and the hand keeps the bow. No test reads `tilt`, `sounding` or `clearance`, and none is refused.

- satisfied: false

# src/primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke.ts#AutoMovieMotionHumanInstrumentStroke.stickStroke

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A height over the surface, the contact and the return are three goals of the stick's face. Seconds left out by the author follow from the measured way.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

A height that varies is written as one metre with a factor, which the compiler multiplies.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The suite strikes a drum with either hand at two fixed heights and a varied one, on two bodies, twice each. The face of the stick must reach that height, the head and the height again, each in its stated seconds or in those of the way it repeats, and a height past the arm is refused. In the left hand the case stays red: a prop held at entry lies there with its shaft turned back along the forearm, and the engine offers no hold that chooses the way.

- satisfied: false
