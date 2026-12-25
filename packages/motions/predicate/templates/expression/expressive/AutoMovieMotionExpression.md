# src/templates/expression/expressive/AutoMovieMotionExpression.ts#AutoMovieMotionExpression.named

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`named` returns the record of a face, not an action (`AutoMovieMotionExpression.ts:40`). Required: move it out of the published motion templates.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It gives a bare face the intensity 1 and the times 0.3, 1.5 and 0.5 (`AutoMovieMotionExpression.ts:41`). Required: state them in the table or take them from the author.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No test calls `named`. Required: play a face of each table through the SDK. The suite was not run in this review.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionExpression.ts#AutoMovieMotionExpression.show

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`show` returns one act in which the face comes, stays with its trail and blinks and goes.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It takes times and intensity from the face's table and places the blinks at `lag + hold / 2` (`AutoMovieMotionExpression.ts:76-88`). Required: take the moment of the blinks and the times from the author.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No test calls `show`; only the staged cases use it. Required: play it through the SDK and check the envelope and the blinks. The suite was not run in this review.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionExpression.ts#AutoMovieMotionExpression.lasts

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`lasts` returns a number of seconds, not an action (`AutoMovieMotionExpression.ts:96`). Required: move it out of the published motion templates.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It only sums the seconds that the face states, with those of its blinks, lag and linger.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No test calls `lasts`. Required: compare it with the moments of a played face. The suite was not run in this review.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionExpression.ts#AutoMovieMotionExpression.blink

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`blink` returns one act that closes and opens both lids as often as stated.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Count and seconds are the author's; shut and open are the two ends of the channel.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No test calls `blink`. Required: play it through the SDK and check the count and the times. The suite was not run in this review.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionExpression.ts#AutoMovieMotionExpression.blinksLast

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`blinksLast` returns a number of seconds, not an action (`AutoMovieMotionExpression.ts:128`). Required: move it out of the published motion templates.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It sums the authored seconds of the blinks and no other value.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No test calls `blinksLast`. Required: compare it with the moments of played blinks. The suite was not run in this review.

- satisfied: false
