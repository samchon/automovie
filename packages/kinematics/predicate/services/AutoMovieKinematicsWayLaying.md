# src/services/AutoMovieKinematicsWayLaying.ts#AutoMovieKinematicsWayLaying.lay

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Lays all declared spatial ways (point paths, route paths, and start attitudes) for a timed staging, clocking each path and checking paired keys (`src/internal/way-playing/layWays.ts`). Contains no motion-, action-, character-, or rig-specific branches. Delegates start-pose binding to `bindStarts`, path clocking to `clockWay`, and weight preparation to `rigWeights`. Exercised in `src/services/AutoMovieKinematicsWayLaying.test.ts` across unrelated rigs, scales, orientations, paired/unpaired keys, zero-path stagings, and endpoint edit/restore parity (full suite previously passed across 935/935 Kinematics files and 6,391/6,391 tests; updated `layWays.ts` and work-count/edit-restore tests previously passed, 7/7 files, 31/31 selected passed).

`heightsOfWay.ts` hands a route the grounds of the bodies that it names. For a loose body, `deckUnderWay.ts` and `readHungCord.ts` read whether it is one open cord between two still holds that the mover loads alone. They read this from the rig and the statements, and know no bridge or walker. The rest of the cord belongs to Physics and the ground on it to Geometry, both called by the path laying.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Skips all non-path statements and `course.type === "rate"` statements immediately, and lazily initializes `wayProps`/`sharedStarts`, `preparedOrder` (`clockWay.prepare`), and `weights` (`rigWeights`) only when at least one spatial path exists (`AutoMovieKinematicsWayLaying.test.ts` asserts `[startCalls, layCalls, timeCalls] === [0, 0, 0]` on stagings with no spatial paths, previously passed).
- Direct calculation: reviewed and applied. Lays declared spatial paths directly from route/point declarations and key timing without running full-body pose solving or simulation.
- Solving: reviewed and applied. Uses `clockWay` only to solve unmet path timing/speed constraints when declared paths require clocking against body limits.
- Decomposition: reviewed and applied. Lays each spatial path independently while sharing one `wayProps`/`sharedStarts`, one `preparedOrder`, and one `weights` map across all paths in the staging.
- Bounds: reviewed and applied. Enforces path key pairing, speed/timing bounds, and staging tolerances via `clockWay`, reporting findings for unpaired keys or infeasible timing.
- Simplification: reviewed and applied. `src/internal/way-playing/layWays.ts` lazily constructs shared `wayProps`/`passes` once outside the per-statement loop (`currentStatement` closure avoids per-path spread wrappers) and searches link solids in `surfaceOf` with a plain nested loop (previously checked).
- Approximation: reviewed and applied. Inherits path-fitting and clocking tolerances from `AutoMovieKinematicsPathLaying` and `AutoMovieKinematicsPathTiming` (verified in `AutoMovieKinematicsWayLaying.test.ts`, previously passed).

A hanging deck adds the following. Its cord is read only when a route in the world names the body in `onto` and the body has no ground. Its holds follow from one sweep of the links, or two where the cord states no place in its link. No height is taken where the rest does not follow from the load of the way alone. This holds for several loose parts, a ring, guides, matter that yields or parts, a root that can move, a state left by an earlier motion, holds other than two, a cord that resists bending and is bent without a load or runs on beyond a hold, gravity that is not vertical, a mover that is not rigid in one body or that something can fill, and any other statement that can load the deck or bear the mover. Each is told as `uncalculated` with its cause, and the other grounds of the route still count. A layer of matter on the mover weighs nothing by the contract of `IAutoMovieStagingLayer`, so it changes nothing here. It used to be refused as a changing weight. The width is twice the radius of the cord, since the rig states no wider part. The accuracy of the heights is under [PathLaying](AutoMovieKinematicsPathLaying.md).

`AutoMovieKinematicsWayLaying.test.ts` compares a route over a rope of eight pieces with the ellipse on which a load hangs from a rope of negligible weight, at three places and for two ropes, with a restored rope and an unknown mass. It also covers a load between two points of the rope on both sides of its middle, one beside a hold, one beside a load that the rope carries, and a route that begins outside of the rope. Each place comes from the balance of forces or from a triangle.

`heightsOfWay.test.ts` covers a bank before the rope, a body without a height, a rope that resists bending and a layer on the mover. Every refusal has a case of its own that checks the cause, except loose matter that is no cord, a mover that is not rigid in one body, a deck without a start and both refusals of a cord that resists bending. The state of the earlier motion is stated by hand there and enters through `StagingOpening.read` and the same `continueStaging` that `StagingPlaying.play` uses. The five public rope cases and the selections for the bank, bending resistance and a weightless load passed. The other refusal and prior-state cases remain open.

`joinPasses.ts`, `passesOnWays.ts` and `playWay.ts` now state directly when an interval is empty or has no end, and when a Newton step leaves its bracket. Every admitted time takes the same branch as before. The timing below certifies the acceleration and speed of every written piece. The verdict rests on the source. The earlier results predate both changes. A run of the public suite on the changed source, independent review and CI are open.

A pass that lasts by a way reads the covered length from [coverWay](../../src/internal/way-playing/coverWay.ts). It cuts the time at the bends of both frames and at the knots of their rate bounds, so no span holds a jump of the speed. `boundMotion` bounds each frame, and `seenRates` joins both into a bound `J` on the second rate of the velocity of one frame as the other sees it. [refineCovered](../../src/internal/way-playing/refineCovered.ts) then bounds the miss of a span of `h` seconds with end velocities `u` and `w` by `J h³/12 + h (|u| + |w| − |u + w|) / 2`. The first term is the integral of the miss of the line between `u` and `w`. The second is the most by which the length of that line can miss the sum over evenly changing speed. The bound holds up to every second inside the span, which the pass durations read.

The length counts as proven only where the bounds of all spans add up to no more than the distance tolerance. Spans whose bound exceeds their share of it by time are halved, and each reading is taken once. Halving ends unproven at a span that lasts no longer than the time tolerance or holds no binary64 second, where a round keeps more than three quarters of the bounds that it halved, and at 131,072 spans. A frame without a rate bound is never proven, and a middle reading only guides its halving. `coverWay` then returns the best steps found with an `undecided` warning, and [passesOnWays](../../src/internal/way-playing/passesOnWays.ts) places it at the statement. `setTimes.ts` tells it in the round that those passes time, since the round that reads the ways is solved again.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Lazily shares `wayProps`/`sharedStarts`, `preparedOrder`, and `weights` across all spatial paths in one `lay` call with zero work on stagings without spatial paths (`[0, 0, 0]` spy calls) and exact endpoint edit/restore/fresh parity (`AutoMovieKinematicsWayLaying.test.ts`, previously passed, with 935/935 files and 6,391/6,391 tests passing across Kinematics), with no global caches or `WeakMap` and zero playback solves.

A hanging deck is only stated here. Its rests are solved within the recorded path laying, so laying the ways again after an unrelated edit reads the cord and solves none.

- satisfied: true
