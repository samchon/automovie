# src/templates/activity/striking/AutoMovieMotionHumanFencing.ts#AutoMovieMotionHumanFencing.armedTravel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The route is `Locomotion.travel` as it stands, with one prepared carry of the weapon added over its base.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Route, weapon and hand are given. How the carried weapon swings with the walk is the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `weapon-armed-travel` asks for the walker at the mark at `arrive` with the sword held, and for a stand at the end.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanFencing.ts#AutoMovieMotionHumanFencing.dropWeapon

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is the household `dropObject` under a fighter's name.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Prop, side and the two durations pass through. The fall after the release is the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `weapon-drop` asks for the grip on the sword before the drop and for no contact with it at the end. Where the sword lands is not asked. The repair is a promise that it lies on the floor.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanFencing.ts#AutoMovieMotionHumanFencing.guard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Custody.move` carries the blade to a pose and holds it there, over an entered stance that must hold the blade. An optional support puts the other hand on it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The name of a guard places the hilt from the shoulder of the blade hand in lengths of that arm and points the blade and its edge. It is authored form for every body, and a goal of the author's own replaces it. The arm under the blade is the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Eight cases from `blade-guard-high-right` to `blade-guard-tail-right` play each guard from its name, and `middle` with the left hand too. Each asks for the way the blade points, the height of the hilt against the shoulder, a blade that stands until the end and a held sword. `blade-guard-low-then-high` changes guards and `blade-guard-authored` holds a place of the author's own. A second hand on the grip is not played. The repair is a case with a longsword and `support`.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanFencing.ts#AutoMovieMotionHumanFencing.cut

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A held tool's edge and one weapon strike with a windup make the cut, through the private `stroke` form. The vertical cut, the club and the knife strokes are calls of it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The line's name places the hilt before the stroke in lengths of the arm and gives the way through the target as the performer sees it. The target frame turns with the performer, so the line holds for a partner, a prop and a point alike. Where the edge is then follows from the weapon's own handle and edge, whatever its length. Windup, way, swing, speed and seconds of the author's own replace these authored values one by one.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Ten cases from `blade-cut-above-right` to `blade-cut-aboveBackhand-left` play the eight lines, two of them with the left hand. Each asks for a blade swung back to the side the line is named after, for an edge that travels from there and is on the target at `stroke`, for a blade that then points ahead and for the order of the stroke. `blade-cut-at-a-partner` stops on a shoulder, `blade-cut-at-nobody-sword`, `blade-cut-at-nobody-knife` and `blade-cut-of-the-bare-hand` play without a target, and `blade-cut-authored` gives every value.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanFencing.ts#AutoMovieMotionHumanFencing.thrust

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The shared `stroke` drives the point without a windup phase, over the entered stance, a step, a lunge or the author's footwork. Lunge, riposte and stab are calls of it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Without values of its own a thrust goes straight ahead as the performer sees the target, at an authored speed. A stroke that is to be parried stops one forearm short, and one that is taken ends there, as its type states. A step and a lunge are in the performer's shoulder widths and leg.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `blade-thrust-right` and `blade-thrust-left` ask for the point on its target with the blade pointing ahead and for some centimetres past it. `blade-thrust-at-nobody` asks for a stretched arm, `blade-thrust-feint` for a point that never arrives, `blade-thrust-parried` for one that stops a forearm short, and the cases with a step and a lunge for the feet. The straightness of the path before the contact is not asked. The repair is a promise on the point's distance from the line.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false
