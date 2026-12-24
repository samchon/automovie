# src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.spanStirrup

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A foot plant in the stirrup, a forward trunk lean, a `Trunk.crouch` when knees are given and a `Grip.drive` that slides the string make the pull. A second hand comes to the string by an arm reach.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

String travel, lean, knees and the three durations are given. Without a named foot it is the one opposite the pulling hand. Broken: the second hand follows a place one hand breadth straight across the stock from the nocking point, while the drawn string runs from there forward to the limbs. Repair: a place on a line between two parts of a prop that follows the line as it bends, which the engine lacks; the place is marked in `spanStirrup`.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `crossbow-span-stirrup` checks `draw` before `spanned`, the left foot on the crossbow between them with the stirrup still under it, the right hand on it at `spanned` and a string nock that has come the whole 0.1397 m, less the film tolerance. The case `crossbow-span-stirrup-both` also checks the second hand one breadth of the hand from the first through the pull. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.spanCranequin

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One hand turns the crank with a `Grip.drive` while the other keeps the grip it entered with, or takes the fore end when `steady` asks for it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Crank angle and durations are given. How far the string comes back for that angle belongs to the crossbow's mechanism.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `crossbow-span-cranequin` winds the last of the crank's thirty turns and checks `wind` before `spanned`, the right hand on the crossbow between them and a nock that has come a thirtieth of the string's way. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.loadBolt

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Handling.putDown` into the crossbow's `nock` socket, by way of the bolt's own `nock`, under another name.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Setback, retreat and the finger release are given, and an omitted carry or withdrawal is timed by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `crossbow-load-bolt` checks that the bolt's nock meets the crossbow's at the end and that the hand has left the bolt. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.aim

## @evidence .agents/skills/contracts/templates.md#primitive-composition

An arm reach takes the held stock to the goal frame and holds it there, beside a prepared carry of the crossbow and, when a support site is named, the other hand's grip on it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The goal frame, the part it is for, the support, the raise and the hold are the author's. The hand is the one that holds the crossbow unless it is named.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `crossbow-aim` checks both hands gripping at `aimed`, the butt within 1.1 breadths of the hand of the shoulder joint then, and the stock on the mark through the hold. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.shoot

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Three stages of one arm reach hold the aim, rise to the recoil frame and come back, a `Hand.driveHeld` of the index finger pulls the trigger and a `Mechanism.drive` takes the string home. A named bolt leaves at `break` by a `Custody.loose` along its own line.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Aim frame, press, trigger and the bolt's speed are given, and the bolt's flight is the compiler's. Broken: the string is driven home over the seconds `rise` and the kick goes to the frame `recoil`, where the freed string and its impulse would do both. Repair: a joint that holds another one until it moves, and an impulse on a held prop, which the engine lacks; the places are marked in `shoot` and `IShoot.recoil`.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `crossbow-shoot` starts spanned with a bolt on the string and checks `aimed`, `break` and `risen` in that order and both grips at `risen`. The finger draws the trigger 12 mm by `break` while the stock keeps to the mark, the string is home by `risen` and has gone all its draw once the stock is back, the bolt flies toward the mark at its stated speed, and the stock is on the mark at the end. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false
