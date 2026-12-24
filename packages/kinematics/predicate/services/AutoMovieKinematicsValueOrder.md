# src/services/AutoMovieKinematicsValueOrder.ts#AutoMovieKinematicsValueOrder.order

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

`order` calls `orderValues` in `src/internal/solve-order/`. The kept frames and directions and their moments come from the declaration, the seconds from the schedule, and which statements count at a moment from what they read. No name is read except for the text of a finding.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

- Values of one moment that the same statements decide are one step (`orderValues.ts`).
- Statements that count: those that hold at the moment and share a movable unknown with the value, directly or through others (`decidingStatements.ts`).
- Rings: one closed path in each strongly connected component, by `AutoMovieGeometryDependency.prepare`. The components follow from two depth first passes, Sharir 1981, doi:10.1016/0898-1221(81)90008-0. Of the statements whose value a step of the ring waits for, the last in the text does not count in this step, and the order is formed again. Each cut takes a statement away, so this ends. The finding names it.
- Order of the rest: topological order that takes the free step with the least second (`orderRings.ts`).

It has no constant, tolerance or limit. Seconds are compared as they are, because equal moments have the same one.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsValueOrder.test.ts` keeps a direction from its own moment and from a later one, keeps a frame where another kept value has put it, and reads a staging of a driven chain that keeps nothing. Of two frames of which each has to be known before the other, the first in the text is found without the second, and the second with the first, beside one finding.

The tests are written and were not run. The kept values stand on one body with ball joints and its load, so no second rig keeps one. Repair: run the file, correct what fails, and keep a frame of the driven chain.

- satisfied: false
