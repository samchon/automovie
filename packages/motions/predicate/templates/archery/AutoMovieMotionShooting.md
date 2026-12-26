# src/templates/archery/AutoMovieMotionShooting.ts#AutoMovieMotionShooting.drawBow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`drawBow` returns one act that takes the string, draws it to its anchors while the weapon points, and keeps it drawn.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Anchors, times, raises, aims and the holding moment are the author's; the string's travel is left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionShooting.test.ts` plays `drawBow` with `placed` and `laid` anchors, `aims`, finite `holds` and `holds: null`, and stated `stance` through the SDK. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

# src/templates/archery/AutoMovieMotionShooting.ts#AutoMovieMotionShooting.shoot

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`shoot` returns one act: the trigger gives, the shot leaves after the lock, the weapon and body answer and come back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Trigger, times, drives, shots, kicks, springs and recovers are inputs.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionShooting.test.ts` plays `shoot` with `keeps`, `leaves` of type `speed`, `place`, and `null`, `grip` and `grip: null`, trigger, kicks, springs, recovers, and stated `stance` through the SDK. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true
