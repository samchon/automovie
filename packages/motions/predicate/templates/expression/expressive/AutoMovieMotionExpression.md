# src/templates/expression/expressive/AutoMovieMotionExpression.ts#AutoMovieMotionExpression.show

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`show` returns one act in which the face comes, stays with its trail and blinks and goes.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`intensity`, `rises`, `holds`, `falls`, and any `blinks` moment (`blinks.at`) are required authored inputs of `IShow` (`AutoMovieMotionExpression.ts:44-55,70-89`); the builder reads no table times or default blink midpoints.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionExpression.test.ts` reads the declaration of `show` for the rise, the hold and the fall, the lag and the linger of what follows, the begin of the blinks and the target of the eyes. It plays no face.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionExpression.ts#AutoMovieMotionExpression.blink

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`blink` returns one act that closes and opens both lids as often as stated.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Count and seconds are the author's; shut and open are the two ends of the channel.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionExpression.test.ts` reads the declaration of `blink` for the count of its passes and the seconds and values of both lids in one. It plays no blink.

- satisfied: false

