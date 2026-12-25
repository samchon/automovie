# src/templates/carrier/AutoMovieMotionMount.ts#AutoMovieMotionMount.mount

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`mount` returns one act: hold, step up, bring the other leg over and sit, with the free leg kept clear.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It states a 0.1 m clearance, 2.8 or 4 s of duration, the beat shares 0.61 and 0.4, the tolerances of the seat and reads the mount from `on` (`AutoMovieMotionMount.ts:84-88`, `191-206`, `209-221`). Required: take the clearance, seconds and tolerances from the author and leave clearance to the compiler.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionMount.test.ts:35-143` only reads the returned statements and never plays the act. Required: play it through the SDK and check the step order, the clearance and the seated end. The suite was not run in this review.

- satisfied: false

# src/templates/carrier/AutoMovieMotionMount.ts#AutoMovieMotionMount.dismount

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`dismount` returns one act: rise, bring the far leg back, step down and let go.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It applies the same 0.1 m clearance, durations, beat shares, landing places 0.42 and tolerances (`AutoMovieMotionMount.ts:133-161`, `209-221`). Required: take these from the author.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionMount.test.ts:35-105` only reads the returned statements and never plays the act. Required: play it through the SDK. The suite was not run in this review.

- satisfied: false
