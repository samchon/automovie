# src/templates/archery/AutoMovieMotionShooting.ts#AutoMovieMotionShooting.drawBow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`drawBow` returns one act that takes the string, draws it to its anchors while the weapon points, and keeps it drawn.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Anchors, times, raises, aims and the holding moment are the author's; the string's travel is left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionShooting.test.ts:54-70` passes `aims: []` and `stance: UNSTATED` and one anchor of type `placed`; aims, a laid anchor, `holds: null` and a stated stance are not observed. Required: play them. The suite was not run in this review.

- satisfied: false

# src/templates/archery/AutoMovieMotionShooting.ts#AutoMovieMotionShooting.shoot

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`shoot` returns one act: the trigger gives, the shot leaves after the lock, the weapon and body answer and come back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Trigger, times, drives, shots, kicks, springs and recovers are inputs.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionShooting.test.ts:72-141` leaves `keeps` empty and `stance: UNSTATED`; kept frames, a `leaves` of type `place`, a `grip: null` and a stated stance are not observed. Required: play them. The suite was not run in this review.

- satisfied: false
