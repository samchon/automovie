# src/templates/carrier/AutoMovieMotionMount.ts#AutoMovieMotionMount.mount

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`mount` returns one act: hold, step up, bring the other leg over and sit, with the free leg kept clear.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`clears`, `mount`, `seatHold`, and explicit beat `times` are required authored inputs of `IMount` (`AutoMovieMotionMount.ts:55-120`); no default clearance, duration, beat shares, seat tolerances, or frame-body guessing remain.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionMount.test.ts:35-143` only reads the returned statements and never plays the act. Required: play it through the SDK and check the step order, the clearance and the seated end. The suite was not run in this review.

- satisfied: false

# src/templates/carrier/AutoMovieMotionMount.ts#AutoMovieMotionMount.dismount

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`dismount` returns one act: rise, bring the far leg back, step down and let go.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`clears`, `mount`, `seatHold`, `footHold`, explicit beat `times`, and explicit `landing` offsets are required authored inputs of `IDismount` (`AutoMovieMotionMount.ts:125-199`); no default durations, beat shares, landing places, or foot tolerances remain.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionMount.test.ts:35-105` only reads the returned statements and never plays the act. Required: play it through the SDK. The suite was not run in this review.

- satisfied: false
