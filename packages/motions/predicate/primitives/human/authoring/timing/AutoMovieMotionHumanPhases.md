# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.beatSequence

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Every beat gets a lead-in and a name, and its second is asked of a tempo or a cue track. The compiler places them.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The lead-in is a share of the interval before the beat, stated as such.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Beats of a tempo and of cues must land on their seconds to within rounding, a slow manner may not move them, and a track with too few beats is refused.

# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.of

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Waiting, approach, contact and release are phases, together with the instants a partner may name.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

A release that is left out takes the approach's length. Seconds are not summed.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The compiled clock has to put every instant at its second and do so again on a second run. Negative, empty and doubled clocks are refused.

# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.pause

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A word for a pause is looked up in the production's own table.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

There is no table of its own.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The words have to give growing seconds, from none upwards.

# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.repeat

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Legs are written out by their count with numbered names, and each may hold where it arrives. Their seconds are placed by the compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Numbering and the order of legs are all that is made here. Keys carry the author's values.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Lifts and landings of two rounds must fall on the expected seconds, including the hold of a leg that does not move.

# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.sequenceResult

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Phases in order make a clock. How a manner stretches them is applied when it is compiled.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It gives the phases a type.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A fixed phase must keep its second while others scale with the manner, and reserved, doubled and empty names are refused.
