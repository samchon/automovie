# src/primitives/passage/AutoMovieMotionTravel.ts#AutoMovieMotionTravel.go

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The way, attitude, turning, keyed and beating parts are declared, but the time law of `keys` is fixed to `eased` (`AutoMovieMotionTravel.ts:176`), so the author cannot state how a rudder, boom or door moves between its values. Add a `pace` to `IKeys` and pass it through.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`ramp = period / 2` (`AutoMovieMotionTravel.ts:179`) derives a physical duration from the period as a default. Make `ramp` a required input of `IBeat`, or leave its absence to the compiler instead of deciding it here.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Only staged cases call it, through `cases/staged/thingMoves.ts:26`; no test of the primitive exists. Unproven: the way `tolerance`, `lasts: null` up to the last mark, `trails`, `ahead`, `from` and `to` of a beat, and the finding for a way that cannot be followed. Add `AutoMovieMotionTravel.test.ts` with those cases. The suite was not run in this review.

- satisfied: false

# src/primitives/passage/AutoMovieMotionTravel.ts#AutoMovieMotionTravel.follow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States each member held at an authored offset from a leader, delayed by authored seconds, with its held directions and optional rolling treads. Nobody measures gaps in the builder.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The delay is declared as a `delayed` frame and the offset as a shift; the builder computes no position.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The only call is the flock of `cases/staged/airCases.ts:72` with `lasts: null`. Unproven: a finite `lasts`, `later: 0`, a bounded `hold`, `rolls` of a member, a second body kind, and the finding for a follower that cannot keep its place (`AutoMovieMotionTravel.ts:238`). Add those cases. The suite was not run in this review.

- satisfied: false

# src/primitives/passage/AutoMovieMotionTravel.ts#AutoMovieMotionTravel.tow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States one join at the hitch with optional turns and rolling treads. The track of the drawn thing follows from rolling, which the compiler solves.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It assembles one relation and one roll per authored tread; no trailer geometry is computed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The only call is `cases/staged/vehicleCases.ts:61` with `lasts: null`. Unproven: a finite `lasts`, an authored `hold`, a sledge without `rolls`, and the finding for a hitch it cannot keep (`AutoMovieMotionTravel.ts:278`). Add `AutoMovieMotionTravel.test.ts` with those cases. The suite was not run in this review.

- satisfied: false
