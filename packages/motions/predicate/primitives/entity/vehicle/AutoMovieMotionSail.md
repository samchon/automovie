# src/primitives/entity/vehicle/AutoMovieMotionSail.ts#AutoMovieMotionSail.plane

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Speed, trim, rise and wetted length are given for a hull on the plane. The hull's height and attitude in the water are laid out by the compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Trim and rise are asked of the author instead of being computed from the speed.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A planing boat must have advanced ten metres in three seconds and lie above its rest height. The trim angle is not read.

# src/primitives/entity/vehicle/AutoMovieMotionSail.ts#AutoMovieMotionSail.prepareWake

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A boat's constant speed and its wake's measures declare a moved water surface. The heights of the water at a place and second are evaluated by the compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The author's props gain a surface type.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test looks at the bow crest and the trough behind the stern, and finds both 4.8 m further on when the hull has gone that far.

# src/primitives/entity/vehicle/AutoMovieMotionSail.ts#AutoMovieMotionSail.steady

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Heading, wind and the boat's figures describe a straight sail. Speed made good, leeway and heel are derived from them by the compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

None of those three is worked out at this place.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A beam reach is played for five seconds, and the hull must go further ahead than aside and never to windward. Heel is not asserted.

# src/primitives/entity/vehicle/AutoMovieMotionSail.ts#AutoMovieMotionSail.turn

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Tacking and jibing are a sail with a new heading. On which side the boat crosses the wind follows from the shorter turn, which the compiler takes.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It passes its props to `steady`.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The suite turns a boat and finds the bow pointing the other way at the end. Tack and jibe are not told apart by an assertion.
