# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.pickUp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`pickUp` returns one act: the holder takes hold, the thing leaves its support and is brought to where it is carried.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Grip, support, times and carry are inputs; keeping the carried place while the thing is held follows the documented meaning of `stays: null`.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionHandling.test.ts` plays `pickUp` with closing members (`closes`), `support: null`, `carry: null`, `stays: 0` and kept `stays`, and stated `stance` through the SDK. `AutoMovieMotionHandling.manner.test.ts` plays `pickUp` under a manner with drawn seeds and skill table values while keeping the outside body unchanged and required support, grip and carry met. Broken: "a holder comes at the asked second, whether or not a member closes behind it, it carries the thing on and its begin is free" in `AutoMovieMotionCollaboration.test.ts`, which plays `pickUp` in its eight combinations of closing, carry and free begin, fails in CI job 161680065583 on `33a710d4480`. Repair: the failing combination in kinematics.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.takeFromCarrier

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`takeFromCarrier` returns one act in which the holder takes hold and the grip bears the thing that stays with its carrier.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It states `pickUp` without support or way and adds no value.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionHandling.test.ts` plays `takeFromCarrier` with `closes: null` and closing members as well as `holds: null` and finite `holds` through the SDK. `AutoMovieMotionHandling.manner.test.ts` plays `takeFromCarrier` under a manner with drawn seeds and skill table values while keeping the outside body unchanged and required grip met. With a stated `stance`, a play case reads that its bearing was compiled into a relation that keeps the body where it stands (`src/internal/test/staging/assertRootBearing.ts`).

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.putDown

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`putDown` returns one act: the thing is brought to its place, both hold it, the holder lets go and may come back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The approach over the authored `clear` and the other values are the author's.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionHandling.test.ts` plays `putDown` with `opens: null` and opening members as well as `stays: null` and finite `stays` through the SDK. `AutoMovieMotionHandling.manner.test.ts` plays `putDown` under a manner with drawn seeds and skill table values while keeping the outside body unchanged and required rest and return met. With a stated `stance`, a play case reads that its bearing was compiled into a relation that keeps the body where it stands (`src/internal/test/staging/assertRootBearing.ts`).

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.putDownAperture

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`putDownAperture` returns one act that leads the thing through the stated places to its place.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The places on the way and the times are the author's.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionHandling.test.ts` plays `putDownAperture` with single and multiple `through` places, `opens`, and `returns` through the SDK. `AutoMovieMotionHandling.manner.test.ts` plays `putDownAperture` under a manner with drawn seeds and skill table values while keeping the outside body unchanged and required aperture passage and rest met. With a stated `stance`, a play case reads that its bearing was compiled into a relation that keeps the body where it stands (`src/internal/test/staging/assertRootBearing.ts`).

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.drawFromCarrier

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`drawFromCarrier` returns one act that draws the held thing along its guide to the free place and may carry it on.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Guide, places and times are inputs.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionHandling.test.ts` plays `drawFromCarrier` with both stated `carry` and `carry: null` through the SDK. `AutoMovieMotionHandling.manner.test.ts` plays `drawFromCarrier` under a manner with drawn seeds and skill table values while keeping the outside body unchanged and required guide clearance and carry met.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.ram

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`ram` returns one act: the tool goes to the mouth, down to its place, stays, drives what it pushes and comes out.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The table that keeps the thing with the tool is built from the two authored depths only. No row is sorted or added here. Where the guide leaves a direction open, the builder declares a wish at contact that states that direction and leaves the others open, chosen from the authored `hold` without a number computed (`AutoMovieMotionHandling.ts:338-349`).

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionHandling.test.ts` plays `ram` with `pushes` (`holds: null` and finite `holds`) and `pushes: null` through the SDK, and `AutoMovieMotionHandling.manner.test.ts` passes `ram` (`pushes: null`) under a manner. Its cases read the mouth at contact and, with a load, that neither the guide nor the driven load misses between contact and home. A case states a `stance` with `bearings` and `balanced`, and reads that the bearing was compiled into a relation that keeps the body where it stands and that every balance row is met.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.feed

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`feed` returns one act in which the thing waits, follows the member from its row to row and stays where it is left.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The rows, the member and the times are inputs; the statements follow them without another value. The author states the `hold` of the ride (`AutoMovieMotionHandling.ts:419-437`).

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionHandling.test.ts` plays `feed` with `rest` and `rest: null`, and with finite `lasts`, `lasts: null`, and `lasts: 0` through the SDK. `AutoMovieMotionHandling.manner.test.ts` plays `feed` under a manner with drawn seeds and skill table values while keeping the outside body unchanged and required wait, tracking and stop met.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.bring

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`bring` returns one act that brings all frames to their marks and holds them after the last one.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Marks and the stay are the author's.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionHandling.test.ts:137-152` checks that `brought` comes with the later end, that `end` follows the stay and that both ends rest at their marks. It is green in CI on `34c2cd1e2b1`. `AutoMovieMotionHandling.manner.test.ts` plays `bring` under a manner with drawn seeds and skill table values while keeping the outside body unchanged and required marks held.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.pour

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`pour` returns one act: the lip comes over the mouth upright, is tipped, stays and is set upright again.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Gap, attitudes and times are the author's.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionHandling.test.ts` plays `pour` with `stance: UNSTATED` through the SDK. `AutoMovieMotionHandling.manner.test.ts` plays `pour` under a manner with drawn seeds and skill table values while keeping the outside body unchanged and required lip position and tilt angles met. With a stated `stance`, a play case reads that its bearing was compiled into a relation that keeps the body where it stands (`src/internal/test/staging/assertRootBearing.ts`).

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.play

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`play` returns one act in which each end touches its places in turn, over the supports.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The score and the supports are inputs.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionHandling.test.ts` plays `play` with empty and non-empty `supports` (borne instrument) through the SDK. `AutoMovieMotionHandling.manner.test.ts` plays `play` under a manner with drawn seeds and skill table values while keeping the outside body unchanged and required key contact met. With a stated `stance`, a play case reads that its bearing was compiled into a relation that keeps the body where it stands (`src/internal/test/staging/assertRootBearing.ts`).

- satisfied: true
