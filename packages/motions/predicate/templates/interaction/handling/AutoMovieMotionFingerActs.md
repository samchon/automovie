# src/templates/interaction/handling/AutoMovieMotionFingerActs.ts#AutoMovieMotionFingerActs.text

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`text` returns one act that brings the places, taps them and returns.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The function adds no value of its own; the taps and places are the author's.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionFingerActs.test.ts` plays `text` with single and multiple voices, populated as well as empty `places` and `returns` through the SDK. `AutoMovieMotionFingerActs.manner.test.ts` plays `text` under a manner with drawn seeds and skill table values while keeping the outside body unchanged and required taps and return met. With a stated `stance`, a play case reads that its bearing was compiled into a relation that keeps the body where it stands (`src/internal/test/staging/assertRootBearing.ts`).

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionFingerActs.ts#AutoMovieMotionFingerActs.turnPage

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`turnPage` returns one act that takes the edge, turns the leaf to its angle and lets go, then returns the holder.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Grip, hinge, angle, times and pace are inputs and nothing is computed from them.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionFingerActs.test.ts` plays `turnPage` with stated `returns` and `returns: null`, and both `eased` and `even` paces through the SDK. `AutoMovieMotionFingerActs.manner.test.ts` plays `turnPage` under a manner with drawn seeds and skill table values while keeping the outside body unchanged and required edge contact, hinge angle and return met. With a stated `stance`, a play case reads that its bearing was compiled into a relation that keeps the body where it stands (`src/internal/test/staging/assertRootBearing.ts`).

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionFingerActs.ts#AutoMovieMotionFingerActs.countMoney

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`countMoney` returns one act in which each piece is put down after the one before has been let go and its holder is back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The function only chains the authored pieces.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionFingerActs.test.ts:84-105` checks each counted moment, the chaining of the second piece and the resting places against seconds derived from the authored times. It is green in CI on `34c2cd1e2b1`. `AutoMovieMotionFingerActs.manner.test.ts` plays `countMoney` under a manner with drawn seeds and skill table values while keeping the outside body unchanged and required placement and return met. With a stated `stance`, a play case reads that its bearing was compiled into a relation that keeps the body where it stands (`src/internal/test/staging/assertRootBearing.ts`).

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionFingerActs.ts#AutoMovieMotionFingerActs.regrasp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`regrasp` returns one act that changes the grip or slides the thing, with the members closing for as long as the new grip holds.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Grips, way, overlap and durations are the author's.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionFingerActs.test.ts` plays `regrasp` for slides and grip changes with `closes: null` and closing members, `holds: null` and finite `holds` through the SDK. `AutoMovieMotionFingerActs.manner.test.ts` plays `regrasp` under a manner with drawn seeds and skill table values while keeping the outside body unchanged and required grip handover met. With a stated `stance`, a play case reads that its bearing was compiled into a relation that keeps the body where it stands (`src/internal/test/staging/assertRootBearing.ts`).

- satisfied: true
