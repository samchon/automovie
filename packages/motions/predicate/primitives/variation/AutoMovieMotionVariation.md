# src/primitives/variation/AutoMovieMotionVariation.ts#AutoMovieMotionVariation.offPlace

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the meant frame, how far habit and chance each miss it along its axes and the key, and declares drawn numbers that the compiler draws by a manner (`AutoMovieMotionVariation.ts:44-51`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Each draw carries the deviation and the greatest miss that the author states for it (`AutoMovieMotionVariation.ts:95-97`). No number is derived from another one, and an axis or a kind of miss that is absent declares no draw.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionVariation.test.ts` checks the declared draws of habit and chance and plays `offPlace` through the public SDK: the greatest miss, a habit that repeats, chance that differs, and an absent axis met exactly. `variationCases.test.ts` compares its levels.

- satisfied: true

# src/primitives/variation/AutoMovieMotionVariation.ts#AutoMovieMotionVariation.offMoment

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the planned moment, how many seconds habit and chance each miss it by and the key, and declares two moments with drawn offsets (`AutoMovieMotionVariation.ts:70-77`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Both draws carry the deviation and the greatest miss that the author states (`AutoMovieMotionVariation.ts:95-97`). A kind of miss that is absent declares an offset of 0.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionVariation.test.ts` checks which draws are declared and plays `offMoment` through the public SDK: the greatest miss, a habit that repeats and chance that differs. `variationCases.test.ts` compares its levels.

- satisfied: true

# src/primitives/variation/AutoMovieMotionVariation.ts#AutoMovieMotionVariation.manner

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the body, the seed, the acts and moments that it draws and how long it acts so (`AutoMovieMotionVariation.ts:89-91`). The draws are the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It passes the input through as one manner statement.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionVariation.test.ts` plays `manner` through the public SDK covering differing seeds, finite `during` bounds, ids omitted from `of`, and an unknown id in `of` producing a compiler finding.

- satisfied: true
