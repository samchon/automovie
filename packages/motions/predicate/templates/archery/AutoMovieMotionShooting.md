# src/templates/archery/AutoMovieMotionShooting.ts#AutoMovieMotionShooting.drawBow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`drawBow` returns one act that takes the string, draws it to its anchors while the weapon points, and keeps it drawn.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Anchors, times, raises, aims and the holding moment are the author's; the string's travel is left to the compiler. The hold of the drawn string is the authored `drawn`, and no authored direction is rewritten.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionShooting.test.ts` plays `drawBow` with `placed` and `laid` anchors, `aims`, finite `holds` and `holds: null`, and stated `stance` through the SDK. `AutoMovieMotionShooting.manner.test.ts` plays `drawBow` under a manner with two seeds, two skill table values, outside-id preservation, and anchor/nock checks. For `aims`, a play case reads the goal as met and the aiming tip within 2 degrees of its mark at arrival and through the hold (`src/internal/test/staging/assertTipAim.ts`). A draw is played with `lead: 1` and with `lead: 0`, where the hand follows the half-drawn string.

- satisfied: true

# src/templates/archery/AutoMovieMotionShooting.ts#AutoMovieMotionShooting.shoot

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`shoot` returns one act: the trigger gives, the shot leaves after the lock, the weapon and body answer and come back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Trigger, times, drives, shots, kicks, springs and recovers are inputs.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionShooting.test.ts` plays `shoot` with `keeps`, `leaves` of type `speed`, `place`, and `null`, `grip` and `grip: null`, trigger, kicks, springs, recovers, and a `stance` with `bearings` through the SDK. `AutoMovieMotionShooting.manner.test.ts` plays `shoot` under a manner with two seeds, two skill table values, outside-id preservation, and launch/flight checks. With the stated `stance`, a play case reads that its bearing was compiled into a relation that keeps the body where it stands (`src/internal/test/staging/assertRootBearing.ts`).

- satisfied: true
