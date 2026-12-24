# src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.ears

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Each ear gets a direction which it holds. The turn of the ear on this horse is solved.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The directions are the author's targets.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Each ear's own axis is read in the head's frame and has to point forward or back as authored.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.jaw

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The jaw opens by an angle, or swings between closed and open for chewing.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Half the angle is the middle of the swing and also its size, and a rate per minute is written per second.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The yawn has to open 18 degrees from shut. The chewing jaw stays within its opening and closes as often as its rate says.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.lip

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The upper lip curls, or the lower jaw hangs.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

A curl is a negative turn on the lip's axis.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The curled lip is read at 45 degrees and the hanging jaw at 8.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.muzzle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The muzzle is brought to a place or to a site of another entity. Neck and head are solved for it.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The point is stated and not derived.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The muzzle has to meet its point, and in a second case a bucket's site.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.threaten

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Ears are pinned and neck and head aim at another animal, followed while it moves. A share of the aim that the head cannot take is lost, since a horse's head does not turn sideways on its neck. The `@todo` at `threaten` waits for an aim that hands this rest to the neck.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Ear directions, target and window are the author's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The face has to point at a target to the side within the stated angle, and the ears to be pinned. The aim fails until the engine hands on the head's rest.

- satisfied: false
