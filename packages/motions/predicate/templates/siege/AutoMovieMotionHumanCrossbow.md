# src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.spanStirrup

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A foot plant in the stirrup, a forward trunk lean and a `Grip.drive` that slides the string make the pull.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

String travel, lean and the three durations are given. Without a named foot it is the one opposite the pulling hand.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `crossbow-span-stirrup` checks `draw` before `spanned`, the left foot on the crossbow between them, the right hand on it at `spanned` and a string nock that has moved.

# src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.spanCranequin

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One hand turns the crank with a `Grip.drive` while the other keeps the grip it entered with, or takes the fore end when `steady` asks for it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Crank angle and durations are given. How far the string comes back for that angle belongs to the crossbow's mechanism.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `crossbow-span-cranequin` checks `wind` before `spanned`, the right hand on the crossbow between them and a nock that has moved.

# src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.loadBolt

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Handling.putDown` into the crossbow's `nock` socket, by way of the bolt's own `nock`, under another name.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Setback, retreat and the finger release are given, and an omitted carry or withdrawal is timed by the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `crossbow-load-bolt` checks that the bolt's nock meets the crossbow's at the end and that the hand has left the bolt.

# src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.aim

## @evidence .agents/skills/contracts/templates.md#primitive-composition

An arm reach takes the held stock to the goal frame and holds it there, beside a prepared carry of the crossbow.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The goal frame, the raise and the hold are the author's. The hand is the one that holds the crossbow unless it is named.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `crossbow-aim` checks the right-hand grip at `aimed`. The stock on its line is not asked.

# src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.shoot

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Three stages of one arm reach hold the aim, rise to the recoil frame and come back. A named bolt leaves at `break` by a `Custody.loose` along its own line.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Aim and recoil frames, press, rise, recovery and the bolt's speed are given. Its flight is the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `crossbow-shoot` checks `aimed`, `break` and `risen` in that order and the grip at `risen`. It looses no bolt.
