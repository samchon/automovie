# src/templates/expression/expressive/AutoMovieMotionExpression.ts#AutoMovieMotionExpression.show

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`show` returns one act in which the face comes, stays with its trail and blinks and goes.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`intensity`, `rises`, `holds`, `falls`, and any `blinks` moment (`blinks.at`) are required authored inputs of `IShow` (`AutoMovieMotionExpression.ts:44-55,70-89`); the builder reads no table times or default blink midpoints.

- satisfied: true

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

