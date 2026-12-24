# src/services/AutoMovieKinematicsPathPlaying.ts#AutoMovieKinematicsPathPlaying.play

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

A way, its progress, the turns stated on it and the tolerance decide the result. The way comes from the declared course and the progress from its timing. A balanced lean reads the acceleration of free fall and the bend of the way. The path runs through `src/internal/path-playing`, `src/internal/motion-addition/unrollPieces`, `refuseWay` and the shared operations of geometry. Nothing on it reads a rig or knows what moves along the way.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

Each piece is the cubic with value and rate at both ends. Its error is at most the fourth power of its seconds over 384, times the greatest fourth derivative. That derivative follows from the rule of products and from the rule of Faà di Bruno for a function of a function. The number of pieces of a way follows from this bound before the first is written. A balanced lean is the angle at which weight and turning press straight into the support, and its parts are halved until the same bound holds. All formulas are of common calculus and statics and were derived here. No published source was read for them.

| Number | Origin | Unit | Holds for |
| --- | --- | --- | --- |
| 384 | error of a cubic with exact ends | 1 | every size |
| 4 / 27 | greatest value of a cubic that rests at 0 at one end, for a rate of 1 at the other | 1 | every size |
| 1e6, most pieces | choice, no motion needs as many | pieces | every way |
| 1e-12 and 1e-9, rounding of a progress | the progress lies between 0 and 1 | share of the way | every length |
| 1e-9, rest of a way | rounding of the speed over the parameter | share of the greatest speed | every length |
| 1e-15, width of the search for a knot | a few steps of a double | share of the seconds | every duration |
| 1e-12, shortest part of a lean | a few thousand steps of a double | share of all seconds | every duration |

The search for a knot ends at its width, and the halving of a lean at its shortest part or at the most pieces. Both are refused with their second and their number.

The clause asks for a published source. Repair: read one for the error of the cubic and one for the balance on a bend, and cite them at `src/internal/path-playing/boundComposition.ts` and `leanWay.ts`.

- satisfied: false

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

The function reads no rig. `AutoMovieKinematicsPathPlaying.test.ts` plays random ways with random attitudes, progresses and tolerances, straight and even ways, stands and lengths of a thousandth and a thousand times. It turns a frame by a heading and a bank and compares it with the product of the turns. It expects a frame that balances to press straight into its support on level ways, forward and backward, from rest and while it faces aside, and 36.3 degrees at 60 m/s on 500 m.

The cases on place and attitude passed in a plain Node process on 2026-12-24. The cases on heading, bank, balance and repeats were never run. Repair: run the test and set this statement by its result.

A stated bank is about the forward axis of the frame, which is read from the direction in which it first moves. On a way that begins backward it is therefore about the direction of travel. The declaration has no axis of the frame that could say otherwise.

- satisfied: false
