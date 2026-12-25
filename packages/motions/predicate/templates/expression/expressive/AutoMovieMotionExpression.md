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

