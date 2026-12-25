# src/templates/expression/expressive/AutoMovieMotionExpression.ts#AutoMovieMotionExpression.show

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`show` returns one act in which the face comes, stays with its trail and blinks and goes.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`intensity`, `rises`, `holds`, `falls`, and any `blinks` moment (`blinks.at`) are required authored inputs of `IShow` (`AutoMovieMotionExpression.ts:44-55,70-89`); the builder reads no table times or default blink midpoints.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionExpression.test.ts` plays `show` through the SDK and asserts the rise/hold/fall envelope, trail lag and linger, blinks, and eye target. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

# src/templates/expression/expressive/AutoMovieMotionExpression.ts#AutoMovieMotionExpression.blink

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`blink` returns one act that closes and opens both lids as often as stated.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Count and seconds are the author's; shut and open are the two ends of the channel.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionExpression.test.ts` plays `blink` through the SDK and asserts the blink count, close/dwell/open timings, and both lids' values. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

