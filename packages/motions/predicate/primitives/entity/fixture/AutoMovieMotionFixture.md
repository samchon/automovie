# src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.conveyor

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The author names the band, its rated speed and the seconds it runs, and gets an entity that stands still with one band travel. The place of every tread and handrail at any second is the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The fields are sorted into a placement and a travel. No tread is placed here.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two belts of another length run at their own speeds and are where the speed puts them after two seconds, with a `tread` cycle, and a speed above the rating is refused.

- satisfied: true

# src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.elevator

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Trips between landings become one indexed travel with its door time and its rated speed, acceleration and jerk. How long a ride takes and when the car arrives follow from those limits in the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The only number made here is the ordinal in `shut1`, `depart1`, `arrive1` and `open1`.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two lifts with other landings ride up and down, stand level at each landing they are sent to, open the car's door and that landing's alone, and a trip the car cannot make is refused.

- satisfied: true

# src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.hammock

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A hammock is the playground swing with nobody pumping it, so the call is passed on with zero pumps. The period comes from the length and gravity inside the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Two zeros are added, and they are what `without pumping` means.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A short and a long hammock turn at the angle they are let go at on every sway, the long one in twice the time for four times the length, and a start past the stop is refused.

- satisfied: true

# src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.pogo

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A hop course on one spot and a tip that keeps its contact are declared. Spring compression, takeoff speed and flight time are left to the compiler. The support length is stated in `hop.leg` though the tip's link has it; the `@todo` there waits for a hop that reads it.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The distance is set to zero because a pogo stays on its point, and nothing is worked out from the hop's figures.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two sticks hop as often as asked, higher than ten centimetres, with the tip on one point through every hop, and no hop at all is refused. The case with a leg that is not the stick's is red until the hop reads the link.

- satisfied: false

# src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.seesaw

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The beam gets one track down to the first stop and one for each push-off to the other. The compiler moves it on those tracks and publishes `landed` and each `land`.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Every push-off is written out as its own track, from the stop its place in the list gives to the other. The `@todo` at `seesaw` waits for a declaration repeated on each cue.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two seesaws publish their events in order, stand at their own stops at each, take their own time to get there, and a push before the beam has landed is refused.

- satisfied: true

# src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.swing

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Hanger, length, first angle, pumps and increment are handed over as a swing travel. The turning points and the widening arc are integrated by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Everything after the placement is copied from the author's props.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Each pumped half swing opens wider by the authored step, a swing four times as long takes twice the time, and a start past the stop is refused.

- satisfied: true

# src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.turntable

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The push is a profile over the spindle and the coast begins at its release. The speed the wheel keeps is read from that profile by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The release speed is not derived here. Only the instant of letting go is passed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The wheel goes on at an even speed after the release, twice as fast after a push twice as far, and a push that ends before it starts is refused.

- satisfied: true
