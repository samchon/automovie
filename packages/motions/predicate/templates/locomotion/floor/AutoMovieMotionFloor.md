# src/templates/locomotion/floor/AutoMovieMotionFloor.ts#AutoMovieMotionFloor.down

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the named positions on the way to the ground with the contacts that bear and the balance, after a still beat (`AutoMovieMotionFloor.ts:48-55`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The positions are the authored data of the action, in shares of the leg and in joint degrees (`src/internal/whole-body/floorWays.ts:96-181`); no value is solved from a body.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No colocated test exists; `floorCases.ts` plays it onto `fours` only and `side` and `seconds` are never passed. Add SDK tests for all five `onto` values, `side`, `seconds` and the order and continuity of the positions. The suite was not run in this review.

- satisfied: false

# src/templates/locomotion/floor/AutoMovieMotionFloor.ts#AutoMovieMotionFloor.up

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the reversed positions, the remapped contacts and the balance from the moment of rising (`AutoMovieMotionFloor.ts:72-92`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The way up is assembled from the declared way down by reversing its order and renaming its moments; nothing is read from a body.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No colocated test exists; only `reactionCases.ts:127` rises, off the back. Unproven: the other four `off` values, `ground`, `side`, `seconds` and continuity with the way down. The suite was not run in this review.

- satisfied: false
