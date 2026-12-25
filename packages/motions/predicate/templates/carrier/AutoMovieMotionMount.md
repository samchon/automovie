# src/templates/carrier/AutoMovieMotionMount.ts#AutoMovieMotionMount.mount

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`mount` returns one act: hold, step up, bring the other leg over and sit, with the free leg kept clear.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`clears`, `mount`, `seatHold`, and explicit beat `times` are required authored inputs of `IMount` (`AutoMovieMotionMount.ts:55-120`); no default clearance, duration, beat shares, seat tolerances, or frame-body guessing remain.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionMount.test.ts` checks structural declarations and plays `mount` through the SDK with a person mounting a horse, asserting beat order, clearance, and seated end. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

# src/templates/carrier/AutoMovieMotionMount.ts#AutoMovieMotionMount.dismount

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`dismount` returns one act: rise, bring the far leg back, step down and let go.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`clears`, `mount`, `seatHold`, `footHold`, explicit beat `times`, and explicit `landing` offsets are required authored inputs of `IDismount` (`AutoMovieMotionMount.ts:125-199`); no default durations, beat shares, landing places, or foot tolerances remain.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionMount.test.ts` checks structural declarations and plays `dismount` through the SDK from seated start to standing on the ground, asserting beat order and grounded landing feet. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true
