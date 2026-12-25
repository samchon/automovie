# src/templates/locomotion/floor/AutoMovieMotionFloor.ts#AutoMovieMotionFloor.down

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the named positions on the way to the ground with the contacts that bear and the balance, after a still beat (`AutoMovieMotionFloor.ts:48-55`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The positions are the authored data of the action, in shares of the leg and in joint degrees (`src/internal/whole-body/floorWays.ts:96-181`); no value is solved from a body.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionFloor.test.ts` plays `down` through the SDK for all five `onto` values (`seat`, `back`, `front`, `hands`, `fours`) with `side`, `ground`, and custom `seconds`, asserting beat order, hip lowering, and join continuity. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

# src/templates/locomotion/floor/AutoMovieMotionFloor.ts#AutoMovieMotionFloor.up

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the reversed positions, the remapped contacts and the balance from the moment of rising (`AutoMovieMotionFloor.ts:72-92`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The way up is assembled from the declared way down by reversing its order and renaming its moments; nothing is read from a body.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionFloor.test.ts` plays `up` through the SDK for all five `off` values (`seat`, `back`, `front`, `hands`, `fours`) with `ground`, `side`, and custom `seconds`, asserting recovery to standing and continuity with `down`. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true
