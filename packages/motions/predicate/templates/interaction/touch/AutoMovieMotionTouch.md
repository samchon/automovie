# src/templates/interaction/touch/AutoMovieMotionTouch.ts#AutoMovieMotionTouch.touch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One group declares the arrival, the stay with rests, slides, taps or misses, the shapes and the returns, and ends with the last end back (`AutoMovieMotionTouch.ts:126-153`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It assembles the authored ends; nothing is computed.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionTouch.test.ts` observes strokes, taps, a miss, a slide, a shape, returns, stated `stance`, `rests` without strokes, a tap with return, and the finding for a place out of reach through the SDK. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

# src/templates/interaction/touch/AutoMovieMotionTouch.ts#AutoMovieMotionTouch.highFive

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One group declares the meeting pair by pair, the dwell, the offers and the returns (`AutoMovieMotionTouch.ts:186-209`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It assembles the authored joins and places.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionTouch.test.ts` observes `highFive` with one pair and offers/returns, empty `offers` and `returns`, several pairs, stated `stance`, and the finding for partners out of reach through the SDK. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

# src/templates/interaction/touch/AutoMovieMotionTouch.ts#AutoMovieMotionTouch.blownKiss

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One group declares the touch, the sending, the opening, the stay and the return with their moments (`AutoMovieMotionTouch.ts:243-275`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It assembles the authored parts.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionTouch.test.ts` observes `blownKiss` with `opens` and `returns` as well as `opens: null`, `returns: null`, and stated `stance` through the SDK. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true
