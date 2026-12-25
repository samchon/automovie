# src/primitives/variation/AutoMovieMotionVariation.ts#AutoMovieMotionVariation.offPlace

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the meant frame, the deviations along its axes, the share that is habit, the key and the cut, and declares drawn numbers that the compiler draws by a manner (`AutoMovieMotionVariation.ts:56-60`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`cut` is a required authored input of `IMiss` (`AutoMovieMotionVariation.ts:31`, `src/internal/variation/drawnOff.ts:23`); the builder chooses no default policy and emits drawn numbers strictly from the authored deviation, share, key, and cut.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionVariation.test.ts` plays `offPlace` through the public SDK covering `cut` bounds, `habit: 0` vs `habit: 1`, and an absent axis met exactly, alongside declaration shape checks and `variationCases.test.ts`. Local Vitest not yet run (pending CI / Draft PR verification).

- satisfied: true

# src/primitives/variation/AutoMovieMotionVariation.ts#AutoMovieMotionVariation.offMoment

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the planned moment, the deviation in seconds, the habit share and the key, and declares two moments with drawn offsets (`AutoMovieMotionVariation.ts:82-85`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`cut` is a required authored input of `IMiss` (`AutoMovieMotionVariation.ts:31`, `src/internal/variation/drawnOff.ts:23`); both habit and occurrence draws use the authored deviation, share, key, and cut with no default policy.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionVariation.test.ts` plays `offMoment` through the public SDK covering `cut` bounds and `habit: 0` vs `habit: 1`, alongside declaration shape checks and `variationCases.test.ts`. Local Vitest not yet run (pending CI / Draft PR verification).

- satisfied: true

# src/primitives/variation/AutoMovieMotionVariation.ts#AutoMovieMotionVariation.manner

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the body, the seed, the acts and moments that it draws and how long it acts so (`AutoMovieMotionVariation.ts:97-99`). The draws are the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It passes the input through as one manner statement.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionVariation.test.ts` plays `manner` through the public SDK covering differing seeds, finite `during` bounds, ids omitted from `of`, and an unknown id in `of` producing a compiler finding. Local Vitest not yet run (pending CI / Draft PR verification).

- satisfied: true
