# src/templates/archery/AutoMovieMotionPistol.ts#AutoMovieMotionPistol.carry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`carry` returns one act that brings the pistol to its carriage in both hands and keeps it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`side`, `how` (`"aim"` or authored `IReadyCarriage`), `reach`, `arrives`, `tolerance`, and `closing` timings are required authored inputs of `ICarry` (`AutoMovieMotionPistol.ts:78-126,204-236`); the builder chooses no default hand, carriage, reach, tolerance, or closing durations.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionPistol.test.ts` plays `carry` for both hands (mirroring) and observes sight placement, eyes, `toward`, `reach`, and `arrives` against input-derived values through the SDK. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

# src/templates/archery/AutoMovieMotionPistol.ts#AutoMovieMotionPistol.fire

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`fire` returns one act that brings the pistol up, breaks the trigger, kicks and comes back on the mark.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`breaks`, `recovers`, `stays`, `tolerance`, `shots`, and `trigger.{meets,releases}` are required authored inputs of `IFire` (`AutoMovieMotionPistol.ts:151-200`), alongside all required `IHeld` inputs; no hidden break, recovery, hold, or trigger timings remain.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionPistol.test.ts` plays `fire` for both hands (mirroring) and observes `shown`, `break`, `launch`, recoil `kick`, bullet `shots`, and recovery back on the mark through the SDK. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true
