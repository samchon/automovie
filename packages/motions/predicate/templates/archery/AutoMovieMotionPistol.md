# src/templates/archery/AutoMovieMotionPistol.ts#AutoMovieMotionPistol.carry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`carry` returns one act that brings the pistol to its carriage in both hands and keeps it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`side`, `how` (`"aim"` or authored `IReadyCarriage`), `reach`, `arrives`, `tolerance`, and `closing` timings are required authored inputs of `ICarry` (`AutoMovieMotionPistol.ts:79-127,205-237`); the builder chooses no default hand, carriage, reach, tolerance, or closing durations.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionPistol.test.ts` reads from the declaration, for either hand, the eye behind the sights, the reach, the side of a ready carriage, the muzzle up or down and how long both hands and the index stay. No small case plays it.

- satisfied: false

# src/templates/archery/AutoMovieMotionPistol.ts#AutoMovieMotionPistol.fire

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`fire` returns one act that brings the pistol up, breaks the trigger, kicks and comes back on the mark.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`breaks`, `recovers`, `stays`, `tolerance`, `shots`, and `trigger.{meets,releases}` are required authored inputs of `IFire` (`AutoMovieMotionPistol.ts:152-201`), alongside all required `IHeld` inputs; no hidden break, recovery, hold, or trigger timings remain.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionPistol.test.ts` reads from the declaration that the trigger breaks once the sights are there, and that the pistol is taken by the kick and comes back on the same mark. No small case plays a shot.

- satisfied: false
