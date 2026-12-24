# src/services/AutoMovieKinematicsMomentTimes.ts#AutoMovieKinematicsMomentTimes.solve

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

Moments are numbers, and bounds, wishes, stated seconds, shares, shifts, events and calls between them decide the result. The path runs through `solveMoments` and the files beside it in `src/internal/moment-times`, `timesFinding`, and the cycles and groups of `AutoMovieGeometryDependency`. Addresses of statements are compared for being equal, which tells what belongs to one that is called off, and are otherwise read for the text of a finding alone. No duration is assumed for anything: a movement that nobody gave one lasts as short as its limit allows and is listed.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

| Part | Method and source |
| --- | --- |
| Bounds | differences of times as edges of a network, solvable exactly when no ring asks for more than nothing: Dechter, Meiri and Pearl, 1991, read as Khatib and others restate it |
| Longest ways and rings | repeated relaxation with predecessors, SciPy `_shortest_path.pyx` at `e29dcb65` |
| Least giving of a ring | Young, Tarjan and Orlin, 1991, sections 2 and 4. Newton's method on the ratio of a ring |
| Wishes | WLO+ by Khatib, Morris, Morris and Venable, IJCAI 2003: find the least greatest miss, freeze what cannot do better, repeat. A miss counts in proportion to its wish |
| Parts that are solved alone | blocks of the network, NetworkX 3.4.2 `_biconnected_dfs` |
| Events and calls | own rule. The plan without them is solved first, then each is taken in the order of its seconds, keeps all seconds before it and plans the rest again |
| What has passed | own rule. Its seconds are fixed, what was called off before is called off again, and a duration between two passed moments is measured and leaves the network (`passBegin.ts`) |
| Wishes that follow a curve | own rule, a fixed point. The durations are first laid one behind the other in the order of their moments, each curve read where its duration then begins, so that one solve is enough where nothing presses them. Otherwise the seconds at which the curves are read are searched, each step along the slope that the tries so far show |
| Bounds that exclude each other | own rule. One of each ring is left out, by its kind and then by its place in the list, and becomes a wish that is met before all others |
| Moments at a share | own rule. The longest ways between them become needs of the times around them, borne in proportion to those times |
| Shifts | own rule. The latest seconds by relaxation backward, then the least seconds above the targets by relaxation forward |

| Number | Origin | Unit | Holds for |
| --- | --- | --- | --- |
| tolerance | the caller | s | the staging. A bound gives way by at most this much |
| tolerance / (1024 moments) | what all edges on one way may be short together stays below a thousandth of the tolerance | s | seconds up to 2^49 times this slack |
| tolerance / 256 | what a way between shares may be short stays above the slack of all edges and far below the tolerance | s | every size |
| 8 rounding steps | the slack has to stand above the rounding of a sum, and equal weights differ by it | 1 | every size |
| 50 rounds of shares | a count that ends the search. A search that it ends keeps its last times and is told as `undecided` | 1 | every size |
| 8 tries of curves | tries in a row without a gain by a whole step. When all of them fail, the last step is 1/64 of a whole one | 1 | every size |
| tolerance / 8 | what a second may still move when wishes from curves count as settled | s | every size |
| 8 sweeps | a count that ends the first laying. It is a place to begin and no result, so what it ends is settled by the solves behind it | 1 | every size |

Seconds are given for every input. A ring that misses more than the tolerance is told as `conflict` with all its members, the missing seconds and the member that is not met. When a need was divided over several times, another division might have held, and the finding is `undecided`. Where the slack cannot tell seconds apart it is widened, and that is told as `range`. A duration whose moment was due before an event that decides it asks nothing any more and is listed as missed. Wishes that follow a curve need not settle, for example where a curve jumps. The nearest seconds count then, and the finding is `undecided` with the statement of the curve, the moment that still moved and its last two seconds.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

The function reads no rig. `AutoMovieKinematicsMomentTimes.test.ts` solves one table of rows for a reach with a grip, for ten passes of a walk on four feet and for an arm of three joints on a turning base, with seconds counted by hand. Its 200 random networks are compared with the plain form of the published method, a bisection with all longest ways. The cases for events, calls, shares and shifts have seconds counted by hand from their rows and bind neither body nor act.

The cases before the wishes that follow a curve passed in a plain Node process on 2026-12-24. Those of the curves, with passes counted by hand, and those of bounds that exclude each other were written or changed afterwards and never run. Repair: run the file, and correct what fails.

- satisfied: false
