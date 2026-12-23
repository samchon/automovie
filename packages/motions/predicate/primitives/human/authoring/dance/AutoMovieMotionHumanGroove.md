# src/primitives/human/authoring/dance/AutoMovieMotionHumanGroove.ts#AutoMovieMotionHumanGroove.clock

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Every part of a beat is a phase: a share of a beat at the author's tempo, or a place between two published cues. The compiler turns both into seconds. The names of the beats are laid out here, one phase after the other; the `@todo` at `clock` waits for a rhythm on a beat track that the compiler evaluates.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The tempo, the number of beats, their parts and the seconds before and after are parameters. Two parts, the beat and the offbeat, are the value taken when none is given. The function only counts parts and names them. A loop still writes every beat out.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The groove suite asks that four beats at 120 add up to four beats of phases, that the first opens half a beat early and the last closes half a beat late, and that a cue track puts each part at its share before the right cue. Its played cases dance on this clock with two bodies.

- satisfied: true

# src/primitives/human/authoring/dance/AutoMovieMotionHumanGroove.ts#AutoMovieMotionHumanGroove.over

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Each hit is a lean, a turn, a crouch or added joint angles over a window between named instants. How the joints and the planted feet carry it is the compiler's work. Every hit is placed by name here; the `@todo` at `over` waits for a rhythm of offsets that is stated once with its pattern.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The sizes, the pattern over the bar and the seconds of a snap are the author's. A weight is the product of the energy and the pattern, both stated. Whether a side is left or right alternates with the hit. A loop still writes out one operation for each hit.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The groove suite asks that a sway crosses from side to side with a turn in between, that the energy is its peak, that a pattern leaves beats out and that a snap starts on the beat and lasts to the next one. The ensemble cases play such moves but promise nothing about them.

- satisfied: true

# src/primitives/human/authoring/dance/AutoMovieMotionHumanGroove.ts#AutoMovieMotionHumanGroove.shoulders

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

It names one move of the two shoulder joints for `over`, which places it on the beats. The rise is stated as an angle of the upper arm joint, so another build lifts its shoulder by another height. The `@todo` at `shoulders` waits for a point of the body that a chain of joints leads.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The degrees are a parameter with no value of its own, and the choice between turns and both together is the author's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The groove suite asks for the left shoulder first and the right one after it, and for one set of angles when they rise together. No feature case asks for the shoulders.

- satisfied: true

# src/primitives/human/authoring/dance/AutoMovieMotionHumanGroove.ts#AutoMovieMotionHumanGroove.nod

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

It names one move of the head for `over`, which places it on the beats. One joint is named for it. The `@todo` at `nod` waits for an attitude of the head that the neck shares.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The degrees and the pattern are the author's and pass through unchanged.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The groove suite asks that the pattern and the degrees of the head arrive as given. No feature case asks for the head.

- satisfied: true

# src/primitives/human/authoring/dance/AutoMovieMotionHumanGroove.ts#AutoMovieMotionHumanGroove.ITimed.at

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

It gives the name of an instant, and a name is all an operation takes from it. It is a function inside a declaration all the same, and data alone may stand there. The `@todo` at `ITimed.at` waits for a part of a beat that is stated as data.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

A place in the list of names is looked up by a call the author makes. A part outside of the music has no name and is refused by the compiler.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The groove suite reads a part before the first beat, two parts inside and the end of the music. The strums and strokes of the music suite are named by it.

- satisfied: true
