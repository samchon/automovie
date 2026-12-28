# src/primitives/passage/AutoMovieMotionTravel.ts#AutoMovieMotionTravel.go

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the way, attitude, rolling treads, turning rates, keyed joints with their authored `pace` (`AutoMovieMotionTravel.ts:175-180`), and beating additions.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`ramp` is a required authored input of `IBeat` (`AutoMovieMotionTravel.ts:132,179`), and marks, rates, keys, paces and wave parameters pass into declarations. `end` is declared directly from `lasts` or the last mark without comparing them, and `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionTravel.test.ts` plays `go` through the public SDK covering `marks`, `faces`, `tolerance`, `lasts: null` up to the last mark, `turns`, `keys` with authored `pace`, `beats` with `trails`, `ahead`, `ramp`, `from` and `to`, an unmovable body reporting a finding for a way that cannot be followed, and a manner drawing `rate`, `flap`, `size` and `lasts` for the named act alone. Some inputs are not observed: no mark states `yaw`, `pitch` or `roll`, no joint states an `axis`, nothing reads the attitude under `faces: "along"`, the `eased` pace of `keys` is read only at its stated times, and neither the `ramp` of a beat nor `tolerance` changes an asserted value.

- satisfied: false

# src/primitives/passage/AutoMovieMotionTravel.ts#AutoMovieMotionTravel.follow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States each member held at an authored offset from a leader, delayed by authored seconds, with its held directions and optional rolling treads. Nobody measures gaps in the builder.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The delay is declared as a `delayed` frame and the offset as a shift; the builder computes no position. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionTravel.test.ts` plays `follow` through the public SDK covering finite `lasts`, `later: 0`, a bounded `hold`, `rolls` of a wheel member alongside a box body kind, and a fixed follower reporting a finding when it cannot keep its place. `AutoMovieMotionTravel.manner.test.ts` verifies under a manner that one seed repeats, another seed differs, required events hold and statements outside `of` stay unchanged. The case "a follower does the same as its leader, so many seconds later" passed with its file in CI job 161680065583 on `33a710d4480`. The stated `hold` bounds a place by 0.05 m, and the case reads the follower within 0.06 m of the leader, which it meets without `hold`, so the effect of `hold` is unobserved.

- satisfied: false

# src/primitives/passage/AutoMovieMotionTravel.ts#AutoMovieMotionTravel.tow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States one join at the hitch with optional turns and rolling treads. The track of the drawn thing follows from rolling, which the compiler solves.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It assembles one relation and one roll per authored tread; no trailer geometry is computed. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionTravel.test.ts` plays `tow` through the public SDK covering finite `lasts`, an authored `hold`, a sledge towed without `rolls`, a rolling tow that releases its cart, and an anchored towed body reporting a finding for a hitch it cannot keep. `AutoMovieMotionTravel.manner.test.ts` verifies under a manner that one seed repeats, another seed differs, required events hold and statements outside `of` stay unchanged. The effect of `hold` is not observed: every tow that states it is pulled along a straight line, where an open and a held `turnY` give the same places.

- satisfied: false
