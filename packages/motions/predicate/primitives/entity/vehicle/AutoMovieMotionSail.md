# src/primitives/entity/vehicle/AutoMovieMotionSail.ts#AutoMovieMotionSail.plane

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Speed, trim, rise and wetted length are given for a hull on the plane. The hull's height and attitude in the water are laid out by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Trim and rise are asked of the author instead of being computed from the speed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Three hulls go exactly at their own speed and lie above their rest height with the bow raised, higher the faster they are, and a hull too slow to plane is refused.

- satisfied: true

# src/primitives/entity/vehicle/AutoMovieMotionSail.ts#AutoMovieMotionSail.prepareWake

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A boat's constant speed and its wake's measures declare a moved water surface. The heights of the water at a place and second are evaluated by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The author's props gain a surface type.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The bow crest and the trough behind go with the hull at three speeds, the crest is as high as its measure asks, and a hull of no length is refused.

- satisfied: true

# src/primitives/entity/vehicle/AutoMovieMotionSail.ts#AutoMovieMotionSail.steady

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Heading, wind and the boat's figures describe a straight sail. Speed made good, leeway and heel are derived from them by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

None of those three is worked out at this place.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A dinghy and a keelboat keep their heading, go further ahead than aside and faster in more wind, heel to leeward on either side, and a wind past the hull's stability is refused.

- satisfied: true

# src/primitives/entity/vehicle/AutoMovieMotionSail.ts#AutoMovieMotionSail.turn

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Tacking and jibing are a sail with a new heading. On which side the boat crosses the wind follows from the shorter turn, which the compiler takes.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It passes its props to `steady`.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Three boats turn the short way to their new heading, through the wind and before it, to either hand and never faster than their rate, and a turn that cannot finish in time is refused.

- satisfied: true
