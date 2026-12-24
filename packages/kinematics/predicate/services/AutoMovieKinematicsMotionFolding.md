# src/services/AutoMovieKinematicsMotionFolding.ts#AutoMovieKinematicsMotionFolding.fold

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The curves of the movement and of the corrections decide the result, with the roots and coordinates that the demand names. The path runs through `foldMotion`, `correctCurve`, `foldCurve`, `repeatCurve`, `shareKnots`, `standCurve`, `addCurves`, `chainCurves`, `cutCurve`, `rewriteCurve`, `curveKnots`, `curveStretch`, `knotCurve`, `leastWorkFinding` and `refuseLeastWork` in `src/internal/least-work`, and through the cubic pieces of `@automovie/geometry`. None of them reads a rig or a name.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

The sum of two cubics is a cubic between common knots, and a cubic that begins later is the same polynomial written from another begin. Both are identities and need no source. A knot goes when value, rate, second and third derivative of both pieces beside it agree, each multiplied by the length of the piece to its power, so that all four are of one unit.

Equal passes are kept once in the last fold. A curve is a repeat when its knots come again after one length and each piece has the numbers of the piece one pass before it, but for a constant rise. The fewest knots that repeat are taken. An attitude repeats only without a rise.

| Number | Origin | Unit | Holds for |
| --- | --- | --- | --- |
| `2^-40`, closeness of two pieces or of two passes that are one | above the rounding of a sum of two cubics, `2^-53` for each operation | share of the greatest size in the piece | every unit and length, because it is a share |

A piece is compared with the first one that it continues and not with its neighbour, and a pass with the first pass, so errors do not add up. No knot is removed for being nearly needless, so the stated tolerance is never spent.

A demand leaves out whole curves. It has a time for each coordinate, and that time is not used: what is needed at any time is kept over all of it. The stored form has one curve for each coordinate, so passes behind a movement that differs stay written out.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsMotionFolding.test.ts` lays two corrections on the root and on the coordinates of a machine, of a body with two legs and of one with four, whose curves have other knots than the corrections. It reads all numbers at 61 seconds and expects the sum within 1e-12, equal bits in the pieces that no correction cuts, and nothing left to fold a second time. A correction and its opposite have to leave the knots of the base alone.

A demand for the root and one coordinate has to leave exactly their curves, with every bit. A curve of equal passes, level or rising, has to come back as one pass with its count and its rise, and to have the same values as before.

Corrections that overlap are refused, because the contract states that they do not, and one in another frame, because its numbers cannot be added.

Three cases passed in a plain Node process on 2026-12-24. The two cases on the driven chain waited for the reading of a staging, and those on the demand and on equal passes were written later. None of them has run. The suite itself has not run.

- satisfied: false
