# src/primitives/variation/AutoMovieMotionVariation.ts#AutoMovieMotionVariation.between

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

It states no outcome and returns no declaration: it returns a plain table of numbers mixed from two tables (`AutoMovieMotionVariation.ts:41-44`), although every public motion function returns only declaration nodes and references. Move the mix to the caller or an internal helper, or declare the skill numbers so that the compiler can mix them.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The linear mix of two sets of the author by the share of the author reads no body (`AutoMovieMotionVariation.ts:43`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionVariation.test.ts:38-44` covers the two ends and the middle, and `variationCases.ts:53` plays the mixed set.

- satisfied: true

# src/primitives/variation/AutoMovieMotionVariation.ts#AutoMovieMotionVariation.offPlace

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the meant frame, the deviations along its axes, the share that is habit, the key and the cut, and declares drawn numbers that the compiler draws by a manner (`AutoMovieMotionVariation.ts:56-60`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

An absent `cut` becomes 2 (`src/internal/variation/drawnOff.ts:24`). This is a default policy chosen by motion code, which the rules forbid: a value of a study is an input with its source, never a default. Make `cut` a required input of `IMiss`.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionVariation.test.ts:22-28` checks the declared shape, and `variationCases.test.ts:28-54` observes the misses. Unproven: `cut` through the public function, `habit` of 0 and 1 and an absent axis in the played result. Add those cases. The suite was not run in this review.

- satisfied: false

# src/primitives/variation/AutoMovieMotionVariation.ts#AutoMovieMotionVariation.offMoment

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the planned moment, the deviation in seconds, the habit share and the key, and declares two moments with drawn offsets (`AutoMovieMotionVariation.ts:82-85`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

An absent `cut` becomes 2 (`src/internal/variation/drawnOff.ts:24`). Make `cut` a required input of `IMiss`.

- satisfied: false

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
