# src/authoring/AutoMovieMotionHumanRepeat.ts#AutoMovieMotionHumanRepeat.IJointOrbit

## @evidence contracts/development/common.md#meaningful-documentation

The two signed fractions in [-1, 1] select offsets from each named bone's flexion and abduction ranges.

## @evidence contracts/development/design.md#principled-representation

The fractions name the clinical axes used at successive points of the orbit. The range check admits each fraction before the bones are read.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The input describes the bones and range shares independently of the action that repeats the orbit. The existing joint stroke represents its result.

# src/authoring/AutoMovieMotionHumanRepeat.ts#AutoMovieMotionHumanRepeat.jointOrbit

## @evidence contracts/development/common.md#meaningful-documentation

The returned degree offsets are ready for the repeated joint stroke. A missing clinical axis contributes zero.

## @evidence contracts/development/implementation.md#principled-implementation

Midcycle uses the flexion range multiplied by its share. The abduction range supplies the second orbit axis, with its opposite applied at the first quarter by the joint stroke.

## @evidence contracts/development/implementation.md#efficient-algorithms

One pass over the bones builds both offset tables before the repeated track is prepared. Playback consumes the tables through the existing joint stroke.

# src/authoring/AutoMovieMotionHumanRepeat.ts#AutoMovieMotionHumanRepeat.length

## @evidence contracts/development/common.md#meaningful-documentation

The count is a positive integer. Cycle seconds take precedence over pace when authored, and the phase that uses the duration admits its length.

## @evidence contracts/development/implementation.md#principled-implementation

An authored period repeats exactly for the stated count. A paced stroke uses its excursion and the given speed, with a closed trace consuming one traversal per cycle.

## @evidence contracts/development/implementation.md#efficient-algorithms

An authored period requires one multiplication after count admission. Only a paced stroke reads a speed and measures its path.
