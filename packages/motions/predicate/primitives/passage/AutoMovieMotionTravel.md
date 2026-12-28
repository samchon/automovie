# src/primitives/passage/AutoMovieMotionTravel.ts#AutoMovieMotionTravel.go

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the way, attitude, rolling treads, turning rates, keyed joints with their authored `pace` (`AutoMovieMotionTravel.ts:209-214`), and beating additions.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`ramp` is a required authored input of `IBeat` (`AutoMovieMotionTravel.ts:158,217-220`), and marks, rates, keys, paces and wave parameters pass into declarations. `end` is declared directly from `lasts` or the last mark without comparing them, and `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionTravel.test.ts` plays `go` through the public SDK covering `marks`, `faces`, `tolerance`, `lasts: null` up to the last mark, `turns`, `keys` with authored `pace`, `beats` with `trails`, `ahead`, `ramp`, `from` and `to`, an unmovable body reporting a finding for a way that cannot be followed, and a manner drawing `rate`, `flap`, `size` and `lasts` for the named act alone. The same file reads `yaw`, `pitch` and `roll` of a mark, the attitude under `faces: "along"`, the `eased` pace between its stated times, the `ramp` of a beat and `tolerance` (`936cc2accbc`). All 20 cases of the file passed in the owner's local run of the committed work on `fefb5c3d07b`, which is not a CI run. The effect of the `axis` of a joint is read by "turns and keys select different axes on the same joint", on a rotor of two axes, committed as `baee7966d91`. Both its assignments of the two axes passed in CI job 161743079157 on `e545a5d01f5`, where leaving the axes out raised four reference findings.

- satisfied: true

# src/primitives/passage/AutoMovieMotionTravel.ts#AutoMovieMotionTravel.follow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States each member held at an authored offset from a leader, delayed by authored seconds, with its held directions and optional rolling treads. Nobody measures gaps in the builder.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The delay is declared as a `delayed` frame and the offset as a shift; the builder computes no position. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionTravel.test.ts` plays `follow` through the public SDK covering finite `lasts`, `later: 0`, a bounded `hold`, `rolls` of a wheel member alongside a box body kind, and a fixed follower reporting a finding when it cannot keep its place. `AutoMovieMotionTravel.manner.test.ts` verifies under a manner that one seed repeats, another seed differs, required events hold and statements outside `of` stay unchanged. The case "a follower does the same as its leader, so many seconds later" passed with its file in CI job 161700063547 on `b21a7ccde6f`. The case "a fixed follower stays 30 mm aside only when the hold allows it" reads the effect of `hold` (`936cc2accbc`) and passed with all 20 cases of its file in the owner's local run on `fefb5c3d07b`, which is not a CI run.

- satisfied: true

# src/primitives/passage/AutoMovieMotionTravel.ts#AutoMovieMotionTravel.tow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States one join at the hitch with optional turns and rolling treads. The track of the drawn thing follows from rolling, which the compiler solves.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It assembles one relation and one roll per authored tread; no trailer geometry is computed. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionTravel.test.ts` plays `tow` through the public SDK covering finite `lasts`, an authored `hold`, a sledge towed without `rolls`, a rolling tow that releases its cart, and an anchored towed body reporting a finding for a hitch it cannot keep. `AutoMovieMotionTravel.manner.test.ts` verifies under a manner that one seed repeats, another seed differs, required events hold and statements outside `of` stay unchanged. The case "the hitch turns the sledge unless it can pivot on its guide" reads the effect of `hold` on a turning tow (`936cc2accbc`) and passed with all 20 cases of its file in the owner's local run on `fefb5c3d07b`, which is not a CI run.

- satisfied: true
