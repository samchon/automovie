# src/primitives/human/authoring/dance/AutoMovieMotionHumanGroove.ts#AutoMovieMotionHumanGroove.clock

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Every part of a beat is a phase: a share of a beat at the author's tempo, or a place between two published cues. The compiler turns both into seconds.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The tempo, the number of beats, their parts and the seconds before and after are parameters. Two parts, the beat and the offbeat, are the value taken when none is given. The function only counts parts and names them.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The groove suite asks that four beats at 120 add up to four beats of phases, that the first opens half a beat early and the last closes half a beat late, and that a cue track puts each part at its share before the right cue. No feature case plays a bare clock; the ensemble cases play their passages on it.

# src/primitives/human/authoring/dance/AutoMovieMotionHumanGroove.ts#AutoMovieMotionHumanGroove.over

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Each hit is a lean, a turn, a crouch or added joint angles over a window between named instants. How the joints and the planted feet carry it is the compiler's work.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The sizes, the pattern over the bar and the seconds of a snap are the author's. A weight is the product of the energy and the pattern, both stated. Whether a side is left or right alternates with the hit.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The groove suite asks that a sway crosses from side to side with a turn in between, that the energy is its peak, that a pattern leaves beats out and that a snap starts on the beat and lasts to the next one. The ensemble cases play such moves but promise nothing about them.

# src/primitives/human/authoring/dance/AutoMovieMotionHumanGroove.ts#AutoMovieMotionHumanGroove.shoulders

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

It names one move of the two shoulder joints for `over`, which places it on the beats.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The degrees are a parameter with no value of its own, and the choice between turns and both together is the author's.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The groove suite asks for the left shoulder first and the right one after it, and for one set of angles when they rise together. No feature case asks for the shoulders.

# src/primitives/human/authoring/dance/AutoMovieMotionHumanGroove.ts#AutoMovieMotionHumanGroove.nod

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

It names one move of the head for `over`, which places it on the beats.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The degrees and the pattern are the author's and pass through unchanged.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The groove suite asks that the pattern and the degrees of the head arrive as given. No feature case asks for the head.

# src/primitives/human/authoring/dance/AutoMovieMotionHumanGroove.ts#AutoMovieMotionHumanGroove.ITimed.at

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

It gives the name of an instant, and a name is all an operation takes from it. The second behind the name stays with the compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Only a place in the list of names is looked up. A part before the music or after it gets the nearest end.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The groove suite reads a part before the first beat, two parts inside and the end of the music. The strums and strokes of the music suite are named by it.
