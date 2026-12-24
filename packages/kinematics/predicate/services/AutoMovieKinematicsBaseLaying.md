# src/services/AutoMovieKinematicsBaseLaying.ts#AutoMovieKinematicsBaseLaying.lay

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The bases of the declaration decide the result with the seconds of the schedule, the state in which each body begins, and three things of the rig: how a coordinate acts, its greatest acceleration and the parts of a share. The path runs through `layBases`, `readBases`, `layTrack`, `joinUses`, `pacedWay`, `keyedWay`, `keyedRates`, `easedWay`, `stepAt`, `runOut`, `orderKeys`, `statedStart`, `statementInterval`, `standingFrame`, `coordinateFreedom`, `coordinateTolerance`, `knotCurve`, `curveKnots`, `curveStretch`, `rewriteCurve`, `cutCurve`, `addCurves`, `chainCurves`, `foldCurve`, `readKnot`, `leastWorkFinding` and `refuseLeastWork` in `src/internal/least-work`, through `AutoMovieKinematicsEasedStep.shape`, and through the cubic pieces and rigid transforms of `@automovie/geometry`. Names are only compared with each other and written into refusals.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

Between keys the curve is a cubic with stated values and rates at both ends. Open rates have the least integral of the squared acceleration, which is the natural property of a cubic spline, within the range from 0 to 3 times the smaller neighbouring slope, in which a cubic does not run back. That range is known from Fritsch and Carlson, SIAM Journal on Numerical Analysis 17, 1980. The paper was not opened, and the bound was derived by hand from the two zeros of the rate. The rates are found one after the other, each exactly, and a step passes on at most half of a change, so the repeats converge from every begin.

An eased pace takes its step from `AutoMovieKinematicsEasedStep`. A rate that is left runs out over two cubics whose change of rate is a triangle. What a base and the state before it differ in is one cubic beside the base with that value and rate at its begin and 0 at its end.

| Number | Origin | Unit | Holds for |
| --- | --- | --- | --- |
| 1e-9, change that ends the repeats | share of the greatest slope or stated rate, so far below every tolerance | 1 | every length and speed, because it is a share |
| `2^-40`, closeness of two pieces that are one | above the rounding of a sum of two cubics, `2^-53` for each operation | share of the greatest size in the piece | the same |
| 5/12 and 1/2, way of the run-out at half and at the end | integral of the triangle | share of rate times time | the same |
| 2, seconds of the run-out times acceleration over rate | peak of the triangle | 1 | the same |
| 1/2, share at which an eased pace is fastest when none is stated | the declaration's own default | share of the time | every eased base |

Missing: `even`, `fastest` and `damped` paces, a root in a frame that moves, a share that comfort divides, and followers of a coupling, all in `pacedWay` and `readBases`. The first three are refused as `unsupported`. A follower keeps its value, and `AutoMovieKinematicsBaseChecking` has to find that.

- satisfied: false

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsBaseLaying.test.ts` runs one hinge with a stated acceleration on a machine, one without on a body with four legs, and one direction of a ball on a body with two legs through the same cases. It expects the stated values at the keys, no jump of value or rate at any knot, the length and the way of a run-out by hand, passes that go on into each other, a later base that is played as if it were alone behind its ramp, an eased base with a stated rate at a key, the parts of a share, and a root that turns by the shortest way when its attitudes are stated by opposite numbers. A first value that jumps is refused because no played motion has one, and two bases at one time because both cannot be played.

These seven cases passed in a plain Node process on 2026-12-24, the machine with rest values inside its ranges. The five cases that begin with a declared staging wait for its reading and for the phases. The suite itself runs in CI.

- satisfied: false
