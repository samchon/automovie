# src/services/AutoMovieKinematicsMotionFolding.ts#AutoMovieKinematicsMotionFolding.fold

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The curves of the movement and of the corrections decide the result. The path runs through `foldMotion`, `correctCurve`, `foldCurve`, `shareKnots`, `standCurve`, `addCurves`, `chainCurves`, `cutCurve`, `rewriteCurve`, `curveKnots`, `curveStretch`, `knotCurve`, `leastWorkFinding` and `refuseLeastWork` in `src/internal/least-work`, and through the cubic pieces of `@automovie/geometry`. None of them reads a rig or a name.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

The sum of two cubics is a cubic between common knots, and a cubic that begins later is the same polynomial written from another begin. Both are identities and need no source. A knot goes when value, rate, second and third derivative of both pieces beside it agree, each multiplied by the length of the piece to its power, so that all four are of one unit.

| Number | Origin | Unit | Holds for |
| --- | --- | --- | --- |
| `2^-40`, closeness of two pieces that are one | above the rounding of a sum of two cubics, `2^-53` for each operation | share of the greatest size in the piece | every unit and length, because it is a share |

A piece is compared with the first one that it continues and not with its neighbour, so errors do not add up. No knot is removed for being nearly needless, so the stated tolerance is never spent.

Missing: leaving out what a demand does not name, which `foldMotion` refuses as `unsupported`, and storing equal passes once. A curve that already comes again keeps its form where no correction lies on it.

- satisfied: false

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsMotionFolding.test.ts` lays two corrections on the root and on the coordinates of a machine, of a body with two legs and of one with four, whose curves have other knots than the corrections. It reads all numbers at 61 seconds and expects the sum within 1e-12, equal bits in the pieces that no correction cuts, and nothing left to fold a second time. A correction and its opposite have to leave the knots of the base alone. Corrections that overlap are refused, because the contract states that they do not, and one in another frame, because its numbers cannot be added.

These three cases passed in a plain Node process on 2026-12-24. The two cases on the driven chain wait for the reading of a staging. The suite itself runs in CI.

- satisfied: false
