# src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.ears

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Each ear gets a direction which it holds. The turn of the ear on this horse is solved.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The directions are the author's targets.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The face table plays one ear forward and one pinned back and asks for a legged act that ends after its start. The direction of the ears is not compared.

# src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.jaw

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The jaw opens by an angle, or swings between closed and open for chewing.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Half the angle is the middle of the swing and also its size, and a rate per minute is written per second.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Chewing and a yawn are both played in the face table for type and length. The opening of the jaw in degrees is not read, and the rate of chewing is not either.

# src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.lip

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The upper lip curls, or the lower jaw hangs.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

A curl is a negative turn on the lip's axis.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A curled lip is played by the suite, which looks at the kind of movement and its end. The angle of the lip has no assertion.

# src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.muzzle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The muzzle is brought to a point of the world. Neck and head are solved for it.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The point is stated and not derived.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A muzzle on its way to a point in front is played with the other expressions. Its distance from that point is not measured by the test.

# src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.threaten

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Pinned ears and turned neck and head are held as one attitude.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Ears are directions and the rest are turns, as the author gave them.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The suite plays one horse that threatens with pinned ears and a turned neck and wants only the type and a duration. No film of this package puts a second horse before it.
