# src/templates/interaction/touch/AutoMovieMotionTouch.ts#AutoMovieMotionTouch.touch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One group declares the arrival, the stay with rests, slides, taps or misses, the shapes and the returns, and ends with the last end back (`AutoMovieMotionTouch.ts:126-153`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It assembles the authored ends; nothing is computed.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionTouch.test.ts:31-99` observes strokes, taps, a miss, a slide, a shape and the returns. Unproven: the effect of `stance`, `rests` without strokes, a tap with a return and the finding for a place out of reach. The suite was not run in this review.

- satisfied: false

# src/templates/interaction/touch/AutoMovieMotionTouch.ts#AutoMovieMotionTouch.highFive

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One group declares the meeting pair by pair, the dwell, the offers and the returns (`AutoMovieMotionTouch.ts:186-209`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It assembles the authored joins and places.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionTouch.test.ts:101-116` observes one pair with an offer and a return. Unproven: empty `offers` and `returns`, several pairs, `stance` and the finding for partners out of reach. The suite was not run in this review.

- satisfied: false

# src/templates/interaction/touch/AutoMovieMotionTouch.ts#AutoMovieMotionTouch.blownKiss

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One group declares the touch, the sending, the opening, the stay and the return with their moments (`AutoMovieMotionTouch.ts:243-275`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It assembles the authored parts.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionTouch.test.ts:118-134` observes the whole action with `opens` and `returns`. Unproven: `opens: null`, `returns: null` and `stance`. The suite was not run in this review.

- satisfied: false
