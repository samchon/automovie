# src/services/AutoMovieKinematicsMomentTimes.ts#AutoMovieKinematicsMomentTimes.solve

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

Moments are numbers, and bounds, wishes and stated seconds between them decide the result. The path runs through `solveMoments` and the files beside it in `src/internal/moment-times`, `timesFinding`, and the cycles and groups of `AutoMovieGeometryDependency`. Names of statements and limits are read for the text of a refusal alone. No duration is assumed for anything: a movement that nobody gave one lasts as short as its limit allows and is listed.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

| Part | Method and source |
| --- | --- |
| Bounds | differences of times as edges of a network, solvable exactly when no ring asks for more than nothing: Dechter, Meiri and Pearl, 1991, read as Khatib and others restate it |
| Longest ways and rings | repeated relaxation with predecessors, SciPy `_shortest_path.pyx` at `e29dcb65` |
| Least giving of a ring | Young, Tarjan and Orlin, 1991, sections 2 and 4. Newton's method on the ratio of a ring |
| Wishes | WLO+ by Khatib, Morris, Morris and Venable, IJCAI 2003: find the least greatest miss, freeze what cannot do better, repeat. A miss counts in proportion to its wish |
| Parts that are solved alone | blocks of the network, NetworkX 3.4.2 `_biconnected_dfs` |

| Number | Origin | Unit | Holds for |
| --- | --- | --- | --- |
| tolerance | the caller | s | the staging. A bound gives way by at most this much |
| tolerance / (1024 moments) | what all edges on one way may be short together stays below a thousandth of the tolerance | s | seconds up to 2^49 times this slack |
| 8 rounding steps | the slack has to stand above the rounding of a sum | 1 | every size |

A ring that misses more than the tolerance is refused as `conflict` with all its members and the missing seconds. Seconds that the slack cannot tell apart are refused as `range`. A share between two moments, a manner that shifts one, a wish that follows a curve, an event that comes and a group that is called off are refused as `unsupported`. The signature names these forms, so the method is not complete for it. The repair is their part of `solveMoments`.

- satisfied: false

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

The function reads no rig. `AutoMovieKinematicsMomentTimes.test.ts` solves one table of rows for a reach with a grip, for ten passes of a walk on four feet and for an arm of three joints on a turning base, with seconds counted by hand. Its 200 random networks agree with the plain form of the published method, a bisection with all longest ways, within a hundredth of the tolerance and in both orders of the list. Seven committed cases and thirteen added ones passed in a plain Node process on 2026-12-24, and so did 8,000 further networks. The suite itself runs in CI. The promises for groups that are called off and for events that come have no test yet, because these forms are refused.

- satisfied: false
