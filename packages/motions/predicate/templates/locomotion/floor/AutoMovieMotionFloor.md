# src/templates/locomotion/floor/AutoMovieMotionFloor.ts#AutoMovieMotionFloor.down

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the named positions on the way to the ground with the contacts that bear and the balance, after a still beat (`AutoMovieMotionFloor.ts:57-74`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The positions are the authored data of the action, in shares of the leg and in joint degrees (`src/internal/whole-body/floorWays.ts`); no value is solved from a body. `timed` gives a beat the seconds that the author states under its own name, and reads no part of a name (`src/internal/whole-body/timed.ts`).

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`floorSupports.test.ts` reads from the declaration, for either side, that the support goes from one part to the next without a gap on each way down. `AutoMovieMotionFloor.bodies.test.ts` plays `down`. Broken: in CI job 161781857829 on `26c017175a5` the cases onto the seat and onto the hands and the case with a person's own seconds of that file failed, the cases onto back, front and fours did not finish, and no passing run of them on a later revision is established.

- satisfied: false

# src/templates/locomotion/floor/AutoMovieMotionFloor.ts#AutoMovieMotionFloor.up

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the positions on the way up, the contacts that bear and the balance from the moment of rising (`AutoMovieMotionFloor.ts:93-106`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each way up is declared as its own list of positions, contacts and balance (`src/internal/whole-body/floorWays.ts:337-463`); no way down is reversed and nothing is read from a body.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`floorSupports.test.ts` reads from the declaration that the way up has the same contacts as the way down in reverse. `AutoMovieMotionFloor.bodies.test.ts` plays `up`. Broken: in CI job 161781857829 on `26c017175a5` the cases onto the seat and onto the hands and the case with a person's own seconds of that file failed, the cases onto back, front and fours did not finish, and no passing run of them on a later revision is established.

- satisfied: false
