# src/templates/activity/striking/AutoMovieMotionStriking.ts#AutoMovieMotionStriking.blow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`blow` returns one act of wind-up, contact, follow-through and return with the ends that are held up.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every end, target, time and speed is the author's; `delivered` only assembles them.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionStriking.test.ts` plays bare blows (`grips: []`, `goes: null`) and a held implement (`grips`, finite `holds`) with a `goes` body course through the SDK. `AutoMovieMotionStriking.manner.test.ts` plays `blow` under a manner with two seeds, two skill table values, outside-id preservation, and target/speed/return checks. A play case reads the compiled bearing of stated `bearings`. Another states `balanced`, `root`, `named`, `free` and `approach`, reads them met at contact (`src/internal/test/staging/deliveryStand.ts`) and reads the earlier peak of `approach` further on halfway through the delivery. It also states `hold` with a held `turnY`, but the target lies in the plane in which the arm does not turn, so the turn it reads is the same without `hold`. No other case states `hold` of a blow, so its effect is unobserved.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionStriking.ts#AutoMovieMotionStriking.guard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`guard` returns one act that takes the guard and keeps it, with the sways and looks on it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Places, times, sways and stance are inputs.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionStriking.test.ts` plays `guard` with finite `lasts` and `lasts: null`, `sways` (verified at quarter- and three-quarter-period extrema on a free coordinate), `looks`, and a stated `stance` through the SDK, and `AutoMovieMotionStriking.manner.test.ts` plays `guard` under a manner with two seeds, two skill table values, outside-id preservation, and target checks. For `looks`, a play case reads the goal as met and the watcher's tip within 2 degrees of its mark at three seconds (`src/internal/test/staging/assertTipAim.ts`).

- satisfied: true

# src/templates/activity/striking/AutoMovieMotionStriking.ts#AutoMovieMotionStriking.defend

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`defend` returns one act that reads the attack, puts the ends in place until after the contact and returns.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The times, the answers and the returns are the author's, and the act changes neither the blow nor its moment.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionStriking.test.ts` plays `defend` with `goes: null`, a `goes` course, and a `stance` with `bearings` through the SDK. `AutoMovieMotionStriking.manner.test.ts` plays `defend` under a manner with two seeds, two skill table values, outside-id preservation, and contact/return checks. With the stated `stance`, a play case reads that its bearing was compiled into a relation that keeps the body where it stands (`src/internal/test/staging/assertRootBearing.ts`).

- satisfied: true

# src/templates/activity/striking/AutoMovieMotionStriking.ts#AutoMovieMotionStriking.exchange

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`exchange` returns one act in which each blow sets out from the contact before and each answer reads its own blow.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The order of the blows and their delays are the author's.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionStriking.test.ts:120-147` checks the moments of two blows and an answer against the authored delays and the places of the ends at them. It is green in CI on `34c2cd1e2b1`. `AutoMovieMotionStriking.manner.test.ts` plays `exchange` under a manner with two seeds, two skill table values, outside-id preservation, and contact/target checks. With a stated `stance` on an answer, the same play reads that its bearing was compiled into a relation that keeps the answering body where it stands (`src/internal/test/staging/assertRootBearing.ts`).

- satisfied: true
