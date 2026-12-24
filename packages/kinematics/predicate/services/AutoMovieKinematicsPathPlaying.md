# src/services/AutoMovieKinematicsPathPlaying.ts#AutoMovieKinematicsPathPlaying.play

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

A way, its progress and the tolerance decide the result. The way comes from the declared course and the progress from its timing. The path runs through `src/internal/path-playing`, `refuseWay` and the shared cubics of geometry. Nothing on it reads a rig or knows what moves along the way.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

Each piece is the cubic with value and rate at both ends. Its error is at most the fourth power of its seconds over 384, times the greatest fourth derivative, and that derivative follows from the chain rule for a cubic of a cubic. The number of pieces follows from this bound before the first is written. Both formulas are of common calculus and were derived here. No published source was read for them, and the test compares the bound with the true distance.

| Number | Origin | Unit | Holds for |
| --- | --- | --- | --- |
| 384 | error of a cubic with exact ends | 1 | every size |
| 1e6, most pieces | choice, no motion needs as many | pieces | every way |
| 1e-12 and 1e-9, rounding of a progress | the progress lies between 0 and 1 | share of the way | every length |
| 1e-15, width of the search for a knot | a few steps of a double | share of the seconds | every duration |

The search for a knot ends at its width. More pieces than the most are refused as `range` with their number.

- satisfied: false

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

The function reads no rig. `AutoMovieKinematicsPathPlaying.test.ts` plays 60 random ways with random attitudes, progresses and tolerances and expects no second to be off by more than the told error, and that to lie within the tolerance. It expects a straight way and an even progress to keep their own pieces, one place while the progress stands, and the same number of pieces for lengths of a thousandth and a thousand times. These cases and one older one passed in a plain Node process on 2026-12-24.

A tolerance of 0 and a progress past the end of the way are impossible requests. A heading and a bank are possible and refused until the turn of the frame over the seconds is written, so the two older cases that ask for them do not pass yet.

- satisfied: false
