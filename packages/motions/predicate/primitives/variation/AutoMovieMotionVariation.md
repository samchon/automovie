# src/primitives/variation/AutoMovieMotionVariation.ts#AutoMovieMotionVariation.offPlace

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the meant frame, the deviations along its axes, the share that is habit, the key and the cut, and declares drawn numbers that the compiler draws by a manner (`AutoMovieMotionVariation.ts:56-60`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`cut` is a required authored input of `IMiss` (`AutoMovieMotionVariation.ts:31`, `src/internal/variation/drawnOff.ts:23`); the builder chooses no default policy and emits drawn numbers strictly from the authored deviation, share, key, and cut.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionVariation.test.ts:22-28` checks the declared shape, and `variationCases.test.ts:28-54` observes the misses. Unproven: `cut` through the public function, `habit` of 0 and 1 and an absent axis in the played result. Add those cases. The suite was not run in this review.

- satisfied: false

# src/primitives/variation/AutoMovieMotionVariation.ts#AutoMovieMotionVariation.offMoment

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the planned moment, the deviation in seconds, the habit share and the key, and declares two moments with drawn offsets (`AutoMovieMotionVariation.ts:82-85`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`cut` is a required authored input of `IMiss` (`AutoMovieMotionVariation.ts:31`, `src/internal/variation/drawnOff.ts:23`); both habit and occurrence draws use the authored deviation, share, key, and cut with no default policy.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionVariation.test.ts:30-36` checks the declared shape, and `variationCases.test.ts:37-60` observes the moments. Unproven: `cut` through the public function and `habit` of 0 and 1. Add those cases. The suite was not run in this review.

- satisfied: false

# src/primitives/variation/AutoMovieMotionVariation.ts#AutoMovieMotionVariation.manner

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the body, the seed, the acts and moments that it draws and how long it acts so (`AutoMovieMotionVariation.ts:97-99`). The draws are the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It passes the input through as one manner statement.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`variationCases.test.ts:28-69` observes the draws of one seed at several levels. Unproven: that another seed draws otherwise, a finite `during`, an id that `of` does not name and the finding for an id that does not exist. Add those cases. The suite was not run in this review.

- satisfied: false
