# src/templates/expression/expressive/AutoMovieMotionExpression.ts#AutoMovieMotionExpression.show

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`show` returns one act in which the face comes, stays with its trail and blinks and goes.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`intensity`, `rises`, `holds`, `falls`, and any `blinks` moment (`blinks.at`) are required authored inputs of `IShow`; the builder reads no table times or default blink midpoints.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionExpression.test.ts` reads the declaration of `show` for the rise, the hold and the fall, the lag and the linger of what follows, the begin of the blinks and the target of the eyes. `AutoMovieMotionExpression.bodies.test.ts` plays `show` (by name and authored weights, joints, follow trail, blinks, and eye aim), and `AutoMovieMotionExpressive.manner.test.ts` plays `show` under a manner with two seeds, two skill table values, outside-id preservation, and weight checks.

- satisfied: true

# src/templates/expression/expressive/AutoMovieMotionExpression.ts#AutoMovieMotionExpression.blink

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`blink` returns one act that closes and opens both lids as often as stated.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Count and seconds are the author's; shut and open are the two ends of the channel.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionExpression.test.ts` reads the declaration of `blink` for the count of its passes and the seconds and values of both lids in one. `AutoMovieMotionExpression.bodies.test.ts` plays `blink` across two passes with continuity checks, and `AutoMovieMotionExpressive.manner.test.ts` plays `blink` under a manner with two seeds, two skill table values, outside-id preservation, and lid-closure checks on both passes.

- satisfied: true

# src/templates/expression/expressive/AutoMovieMotionExpression.ts#AutoMovieMotionExpression.play

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`play` returns one `AutoMovieMotionPosture.play` act mapping authored channel and joint names to body coordinates.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Keys, pace, values and moments are inputs; `valuesOf` only translates names to channel/joint entries.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionExpression.test.ts` checks `play` declaration keys, `AutoMovieMotionExpression.bodies.test.ts` plays keyed postures with continuity across omitted channels, and `AutoMovieMotionExpressive.manner.test.ts` plays `play` under a manner with two seeds, two skill table values, outside-id preservation, and rest return checks. "posture symmetry, rank and joint tolerance belong to the played keys only when stated" reads these inherited inputs on the declared keys and their absence when omitted.

- satisfied: true

