# src/services/AutoMovieKinematicsStretchOrder.ts#AutoMovieKinematicsStretchOrder.order

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

`order` calls `orderStretches` in `src/internal/solve-order/`. Who reads whom comes from the statements that hold at each second, the seconds from the schedule, and the free contacts from the caller. Among bodies that could come next the one that begins first comes first, and then the one with the lower number. No body is first by what it is.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

- Readings: at each second at which something begins or ends, and once between two of them, the parts of `AutoMovieKinematicsSolveOrder` tell which bodies need each other (`findBodyReadings.ts`). Nothing changes between two such seconds, so these are all.
- Bodies that wait for each other: strongly connected components, Sharir 1981, doi:10.1016/0898-1221(81)90008-0, by `AutoMovieGeometryDependency.couple`.
- Cuts: a body is cut where a reading of it ends and where its reader is cut inside of the reading, until nothing is added (`cutBodies.ts`). Each cut is a second of a reading or of an end, and these are finite, so it ends.
- No piece waits for one that ends later. A piece reads another body up to its own end at most, and that body is cut there or before. So every ring of pieces has one common end.
- Loose things that are run together: a request is one more body, which reads its leaders over its whole life and is read by what moves for the statements that name it. The same cuts and the same rings hold for it.
- A begin inside the staging: a reading is cut off at that second, and what a finished movement serves is no reading (`leftOf` in `orderStretches.ts`).
- Order: topological order of the rings that takes the free one that begins first (`orderRings.ts`).

The cuts and the argument are our own and have no published source. It has no constant, tolerance or limit.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsStretchOrder.test.ts` lets one body go to another one, then both to each other at one moment and at two moments, lets one push the other, lets two ignore each other, and leaves the second of a contact free, with and without a ring. In 60 random sets of wishes among three bodies it checks that whoever is read is finished up to that moment, that every body is covered without a gap, and that the stretches of one step end together. A pose without duration and a load with its carrier are read too. The function has no refusal.

The tests are written and were not run. All bodies that wait for each other in them have the same rig. Repair: run the file, correct what fails, and let two unlike rigs wait for each other.

- satisfied: false
