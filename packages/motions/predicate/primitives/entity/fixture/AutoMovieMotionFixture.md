# src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.conveyor

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The author names the band, its rated speed and the seconds it runs, and gets an entity that stands still with one band travel. The place of every tread and handrail at any second is the compiler's.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The fields are sorted into a placement and a travel. No tread is placed here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

One played plan runs a belt at half a metre a second for two seconds and asks for one metre each way, with a `tread` cycle. The condition suite also stands a walker on a running band. No case films it.

# src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.elevator

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Trips between landings become one indexed travel with its door time and its rated speed, acceleration and jerk. How long a ride takes and when the car arrives follow from those limits in the compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The only number made here is the ordinal in `shut1`, `depart1`, `arrive1` and `open1`.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A suite rides a car up and down and reads its height, the car's door and the landing's door, which has to stay shut at another landing. A trip the car cannot make has to be refused. No feature case shows the ride.

# src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.hammock

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A hammock is the playground swing with nobody pumping it, so the call is passed on with zero pumps. The period comes from the length and gravity inside the compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Two zeros are added, and they are what `without pumping` means.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test lets a cradle go at 12 degrees and asks for 12 degrees on the other side at the first turn. How a person lies in it is not tested anywhere.

# src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.pogo

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A hop course on one spot and a tip that keeps its contact are declared. Spring compression, takeoff speed and flight time are left to the compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The distance is set to zero because a pogo stays on its point, and nothing is worked out from the hop's figures.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two hops are played and must lift the model by more than ten centimetres and take over a second. That the tip stays on its point is claimed by the declaration and has no assertion.

# src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.seesaw

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The beam gets one track down to the first stop and one for each push-off to the other. The compiler moves it on those tracks and publishes `landed` and each `land`.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The stop a push leaves from alternates with its place in the list. That is the order of the ends of a seesaw, not a prediction of the beam.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The suite asks for the four events of one push in order, a level beam before the release and 20 degrees at either stop. The riders are not in the test.

# src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.swing

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Hanger, length, first angle, pumps and increment are handed over as a swing travel. The turning points and the widening arc are integrated by the compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Everything after the placement is copied from the author's props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A pumped swing is played and each half swing must open wider than the last, with a `turn1` event. No case puts a child on the seat.

# src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.turntable

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The push is a profile over the spindle and the coast begins at its release. The speed the wheel keeps is read from that profile by the compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The release speed is not derived here. Only the instant of letting go is passed.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A test compares two spans after the release and finds the same angle in both. A second one checks that an unrelated edit does not recompile the potter's wheel.
