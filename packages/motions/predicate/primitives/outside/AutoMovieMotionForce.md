# src/primitives/outside/AutoMovieMotionForce.ts#AutoMovieMotionForce.push

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the place, the axes, the force, an optional moment and size, and the duration, and leaves the answer of the body to the compiler (`AutoMovieMotionForce.ts:41-55`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

One declared force influence with the authored values; nothing is computed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionForce.test.ts:23-31` covers the force and its duration on two masses. Unproven: `moment`, `size`, `in` other than the world and `lasts: null`. Add cases that observe each. The suite was not run in this review.

- satisfied: false

# src/primitives/outside/AutoMovieMotionForce.ts#AutoMovieMotionForce.jolt

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the place, the axes and the momentum at one moment, with an optional angular part (`AutoMovieMotionForce.ts:68-88`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

One declared impulse with the authored values; nothing is computed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionForce.test.ts:33-40` covers the momentum of one box. Unproven: `moment`, `in` other than the world and an articulated body. Add cases that observe each. The suite was not run in this review.

- satisfied: false

# src/primitives/outside/AutoMovieMotionForce.ts#AutoMovieMotionForce.pull

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the two ends, what the line runs over, its length, stretch, damping, breaking and duration (`AutoMovieMotionForce.ts:97-113`). The tension is left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

One declared tie with the authored values; absent options stay absent.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionForce.test.ts:42-52` covers a line that cannot stretch, and `cases/staged/leadCases.ts:55` runs it over a frame. Unproven: a finite `stretch`, `damping`, `breaks`, a finite `lasts` and an observed effect of `over`. Add those cases. The suite was not run in this review.

- satisfied: false

# src/primitives/outside/AutoMovieMotionForce.ts#AutoMovieMotionForce.immerse

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the whole fluid of the influence as the author gives it and its duration (`AutoMovieMotionForce.ts:126-130`). Buoyancy and drag are left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The fluid is spread into one declared law; nothing is computed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionForce.test.ts:54-63` covers a resting body in a fluid of its own density, and `weatherCases.ts:229` a wind. Unproven: `waves`, `shear`, `gusts`, `size`, `viscosity`, a finite `lasts` and drag on an articulated body. Add cases that observe each. The suite was not run in this review.

- satisfied: false

# src/primitives/outside/AutoMovieMotionForce.ts#AutoMovieMotionForce.draw

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the whole field of the influence as the author gives it and its duration (`AutoMovieMotionForce.ts:143-145`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The field is spread into one declared law; nothing is computed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionForce.test.ts:65-71` covers an even field on two masses, and `besideVehicleCases.ts:106` a fall with a craft. Unproven: `central`, `size`, `in` other than the world and a finite `lasts`. Add cases that observe each. The suite was not run in this review.

- satisfied: false
