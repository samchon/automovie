# src/services/AutoMovieKinematicsCoordinateTolerance.ts#AutoMovieKinematicsCoordinateTolerance.read

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

`read` calls `coordinateTolerance` in `src/internal/least-work/`. The unit of the coordinate, the tolerance and the range of its channel decide the number. An id is compared with the ids of the channels and has no other meaning.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

Own rule, a lookup in this order: the tolerance that a channel states, that of the staging for metres, degrees and seconds, and a share of the range.

| Number | Origin | Unit | Holds for |
| --- | --- | --- | --- |
| 1/1000 of the range | declaration of `tolerance` in `IAutoMovieRigChannel` | 1 | channels in another unit than metres, degrees and seconds |

A coordinate in such a unit without a tolerance and without a range gets 0, so only equal values are one.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsCoordinateTolerance.test.ts` reads every coordinate of an excavator, a four-legged and a six-legged machine, and a channel with each kind of tolerance. The expected values are those of the declaration.

The file was never run. Repair: run it, and correct what fails.

- satisfied: false
