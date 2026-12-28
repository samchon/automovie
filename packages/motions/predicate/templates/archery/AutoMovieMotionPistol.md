# src/templates/archery/AutoMovieMotionPistol.ts#AutoMovieMotionPistol.carry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`carry` returns one act that brings the pistol to its carriage in both hands and keeps it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`side`, `how` (`"aim"` or authored `IReadyCarriage`), `reach`, `arrives`, `tolerance`, and `closing` timings are required authored inputs of `ICarry` (`AutoMovieMotionPistol.ts:69-137`); the builder chooses no default hand, carriage, reach, tolerance, or closing durations. `grip.closes` takes `depth` and `spread` from `closing`, reads no joint of the rig and has no default in metres (`src/internal/handling/grip.ts:167-256`).

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionPistol.test.ts` reads from the declaration, for either hand, the eye behind the sights, the reach, the side of a ready carriage, the muzzle up or down and how long both hands and the index stay. Broken: in CI job 161700063547 on `b21a7ccde6f` "is raised as far before the eye as it is asked to, on the line to the mark, reach to wrist" of `AutoMovieMotionPistol.bodies.test.ts` fails, and the carry case of `AutoMovieMotionPistol.manner.test.ts` does not finish.

- satisfied: false

# src/templates/archery/AutoMovieMotionPistol.ts#AutoMovieMotionPistol.fire

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`fire` returns one act that brings the pistol up, breaks the trigger, kicks and comes back on the mark.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`breaks`, `recovers`, `stays`, `tolerance`, `shots`, and `trigger.{meets,releases}` are required authored inputs of `IFire` (`AutoMovieMotionPistol.ts:182-210`), alongside all required `IHeld` inputs; no hidden break, recovery, hold, or trigger timings remain. `grip.closes` takes `depth` and `spread` from `closing`, reads no joint of the rig and has no default in metres (`src/internal/handling/grip.ts:167-256`).

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionPistol.test.ts` reads from the declaration that the trigger breaks once the sights are there, and that the pistol is taken by the kick and comes back on the same mark. Broken: in CI job 161700063547 on `b21a7ccde6f` the shots of `AutoMovieMotionPistol.bodies.test.ts` and `AutoMovieMotionPistol.launch.test.ts` fail and that of `AutoMovieMotionPistol.manner.test.ts` does not finish.

- satisfied: false
