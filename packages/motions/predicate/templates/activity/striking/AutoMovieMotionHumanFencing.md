# src/templates/activity/striking/AutoMovieMotionHumanFencing.ts#AutoMovieMotionHumanFencing.armedTravel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The route is `Locomotion.travel` as it stands, with one prepared carry of the weapon added over its base.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Route, weapon and hand are given. How the carried weapon swings with the walk is the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `weapon-armed-travel` checks that the walker is at the mark at `arrive` with the sword held and ends standing.

# src/templates/activity/striking/AutoMovieMotionHumanFencing.ts#AutoMovieMotionHumanFencing.dropWeapon

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is the household `dropObject` under a fighter's name.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Prop, side and the two durations pass through. The fall after the release is the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `weapon-drop` checks the grip on the sword before the drop and no contact with it at the end. Where it lands is not asked.

# src/templates/activity/striking/AutoMovieMotionHumanFencing.ts#AutoMovieMotionHumanFencing.guard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Custody.move` carries the blade's origin to a pose and holds it there, over an entered stance that must hold the blade. An optional support puts the other hand on it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The goal frame, the raise and the hold are the author's, and the guard's name only labels the instant. The arm under the blade is the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `weapon-guard-low-then-high` checks both guards in order, a point higher in the high guard than in the low one and a sword still held.

# src/templates/activity/striking/AutoMovieMotionHumanFencing.ts#AutoMovieMotionHumanFencing.cut

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A held tool's edge and one weapon strike with a windup make the cut, through the private `stroke` form. The vertical cut, the club and the knife strokes are calls of it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Windup frame, swing, direction, speeds and seconds are given. The sites `edge`, `point` and `grip` are the names a blade carries when the author writes none.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `weapon-fencing-cut` checks the stroke's order, the edge on the target at `stroke`, an edge lower there than at `strokeStart` and a sword still held.

# src/templates/activity/striking/AutoMovieMotionHumanFencing.ts#AutoMovieMotionHumanFencing.thrust

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The shared `stroke` drives the point without a windup phase, over the entered stance or the author's footwork. Lunge, riposte and stab are calls of it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Target, direction, speeds and seconds are given. A thrust that is taken by a parry ends at the contact with no recovery, as its type states.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `weapon-thrust` checks the point on its target at `stroke` with the sword held, and `weapon-strike-taken` stops it on a parry. The straightness of the path is not asked.
