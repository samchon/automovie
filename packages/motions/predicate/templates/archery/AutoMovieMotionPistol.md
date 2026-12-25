# src/templates/archery/AutoMovieMotionPistol.ts#AutoMovieMotionPistol.carry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`carry` returns one act that brings the pistol to its carriage in both hands and keeps it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`side`, `how` (`"aim"` or authored `IReadyCarriage`), `reach`, `arrives`, `tolerance`, and `closing` timings are required authored inputs of `ICarry` (`AutoMovieMotionPistol.ts:78-126,204-236`); the builder chooses no default hand, carriage, reach, tolerance, or closing durations.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionPistol.test.ts:31-33` only checks that both hands mirror each other; the place of the sights, the eyes and `toward`, `reach` and `arrives` are not observed. Required: play them against values derived from the inputs. The suite was not run in this review.

- satisfied: false

# src/templates/archery/AutoMovieMotionPistol.ts#AutoMovieMotionPistol.fire

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`fire` returns one act that brings the pistol up, breaks the trigger, kicks and comes back on the mark.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`breaks`, `recovers`, `stays`, `tolerance`, `shots`, and `trigger.{meets,releases}` are required authored inputs of `IFire` (`AutoMovieMotionPistol.ts:151-200`), alongside all required `IHeld` inputs; no hidden break, recovery, hold, or trigger timings remain.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionPistol.test.ts:35-37` checks mirroring alone; the break, the kick, the launch, the shots and the return to the mark are not observed against expected values. Required: play them. The suite was not run in this review.

- satisfied: false
