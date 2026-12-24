# src/services/AutoMovieKinematicsBaseLaying.ts#AutoMovieKinematicsBaseLaying.lay

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The bases of the declaration decide the result with the seconds of the schedule, the state in which each body begins, the ways that carry roots, and four things of the rig: how a coordinate acts, its limits, its comfort and its couplings. The path begins in `layBases` in `src/internal/least-work`.

- `rootBodies` orders the bodies by what their roots stand on, and `layBody` lays one of them.
- `readBases` reads the keys, with `orderKeys`, `statementInterval`, `statedStart` and `divideValue`. That one divides a share by `divideByShares` or `divideByComfort`.
- `rootAxes` finds the axes of a root, with `standingFrame`, `movingFrame`, `placeSeenFrom` and `placeWithin`.
- `layRoot`, `rootTracks` and `rideTrack` lay a root, also along a way.
- `layTrack` joins the bases of one track, through `joinUses`, `pacedWay`, `keyedWay`, `keyedRates`, `easedWay`, `stepAt`, `timedWay`, `keyWay`, `brakeKnots`, `fadeRate`, `runOut`, `carryKnot` and `fitCurve`.
- `followCouplings` lays what follows, through `followTable`, `tableLine`, `roundCorners`, `followSum`, `followRing`, `viewRing` and `closeRing`.

Beside the small helpers of that folder it calls `AutoMovieKinematicsEasedStep.shape`, `AutoMovieKinematicsPathTiming.time`, `AutoMovieKinematicsFrameReading.place`, `AutoMovieKinematicsTreeSweep.sweep`, and the shared `partComfort`, `massGroup`, `sameContent` and `holdingRelations` of the neighbouring folders. A ring is told by the directions of its joints. Names are only compared with each other and written into refusals.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

Between keys the curve is a cubic with stated values and rates at both ends. Open rates have the least integral of the squared acceleration, which is the natural property of a cubic spline, within the range from 0 to 3 times the smaller neighbouring slope, in which a cubic does not run back. That range is known from Fritsch and Carlson, SIAM Journal on Numerical Analysis 17, 1980. The paper was not opened, and the bound was derived by hand from the two zeros of the rate. The rates are found one after the other, each exactly, and a step passes on at most half of a change, so the repeats converge from every begin.

An eased pace takes its step from `AutoMovieKinematicsEasedStep`. An even, a fastest and a damped pace take their time along the straight way between two keys from `AutoMovieKinematicsPathTiming`. A rate that is left runs out over two cubics whose change of rate is a triangle. What a base and the state before it differ in is one cubic beside the base with that value and rate at its begin and 0 at its end.

A movement that is no cubic, such as one in a frame that turns, is written as cubics with its values and rates at both ends. A piece is halved until it is near enough at its quarters. That is a test at three places and no proof over the whole piece. The rest lies in the half of the tolerance that is kept back, and `AutoMovieKinematicsBaseChecking` tests the curves again.

A share by comfort has the least sum of the costs of its parts. There all costs have one slope, except where a part stands at its range. The slopes are straight between corners, so the two corners around the value give the answer without a search. This is the condition of Karush, Kuhn and Tucker for a separable convex cost. It was derived by hand and no source was opened.

A ring that stays in a plane is closed by a triangle of known sides, by a line that meets a circle, or by two lines that cross. These are the closed forms of plane geometry.

| Number | Origin | Unit | Holds for |
| --- | --- | --- | --- |
| 1e-9, change that ends the repeats | share of the greatest slope or stated rate, so far below every tolerance | 1 | every length and speed, because it is a share |
| `2^-40`, closeness of two pieces that are one, and of a rate that is none | above the rounding of a sum of two cubics, `2^-53` for each operation | share of the greatest size beside it | the same |
| 5/12 and 1/2, way of the run-out at half and at the end | integral of the triangle | share of rate times time | the same |
| 2, seconds of the run-out times acceleration over rate | peak of the triangle | 1 | the same |
| 1/2, share at which an eased pace is fastest when none is stated | the declaration's own default | share of the time | every eased base |
| 1/2, miss at the quarters of a piece | chosen: the other half is left to what lies between them | share of the tolerance of the coordinate | every tolerance, because it is a share |
| `2^-20`, step beside a value that shows how the parts of a share go on | chosen: far above the rounding and far below the distance of two corners | share of the value, or of 1 degree or metre when it is smaller | shares whose corners lie farther apart |
| 1e-12, part of a braking that is none | above the rounding of the seconds of its neighbours | share of its time | every rate |
| 1e-9, jump of a rate that is none | above the rounding of the two sides | share of the greatest rate | every rate |
| 1e-9, seconds between two passages of one row of a table | below the length of any frame that is played | s | tables whose rows are passed less than a billion times a second |
| 1e-9, what may leave the plane of a ring | above the rounding of a chain of turns | share of a unit vector, or metres | rings between a millimetre and some hundred metres |
| 1e-12, way by which a ring may miss its farthest place | above the rounding of its sides | share of their length | every size |

No tolerance is changed where an answer is refused. A base that no curve can meet, a circle of roots, a fastest pace without a limit or a time, and a share by comfort without a comfort come back as the refusals of the contract.

A ring keeps the bend of its begin. A follower without a closed form keeps its value: a ring that leaves its plane or has more than two open coordinates, and a sum with several open coordinates. `AutoMovieKinematicsBaseChecking` finds these when they are missed.

Missing: a stated rate or a lock of a coordinate as a base of its own.

- satisfied: false

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsBaseLaying.test.ts` runs one hinge with a stated acceleration on a machine, one without on a body with four legs, and one direction of a ball on a body with two legs through the same cases.

- The stated values at the keys, no jump of value or rate at any knot, and the length and the way of a run-out by hand.
- Passes that go on into each other, and a later base that is played as if it were alone behind its ramp.
- An eased, an even, a fastest and a damped base with their speeds and seconds by hand, and a stated rate at a key.
- The parts of a share, stated and by comfort. The latter are compared with other divisions of the same sum, none of which may cost less.
- A root that turns by the shortest way when its attitudes are stated by opposite numbers, one in a link that turns, and one whose base rides along a way.
- On a linkage of eight links a table, a sum, a crank with two rods and a cylinder. Each has to be met at all times and without a jump.

The refusals are of things that cannot be. A first value that jumps has no played motion, and two bases at one time cannot both be played. Roots that follow each other have no first one. A fastest movement without a limit and without a time has no length.

Twelve of the 23 cases passed in a plain Node process on 2026-12-24, before the paces, the frames that move, the shares by comfort and the followers were written. Nothing has run since. The suite itself has not run.

- satisfied: false
