# src/services/AutoMovieKinematicsLoadReading.ts#AutoMovieKinematicsLoadReading.IReader.over

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The effort and support paths in [prepareBearingMeasure](../../src/internal/motion-measuring/prepareBearingMeasure.ts) share movement inputs, including the carrier table and resting results. An instantaneous effort request still skips slip fitting. The phase, group, side and choice of slip reading remain distinct.

[prepareRelationLoads](../../src/internal/motion-measuring/prepareRelationLoads.ts) gives this method to a caller that asks for several bounds or spans of one motion. It runs the search of [findLoadOver](../../src/internal/motion-measuring/findLoadOver.ts) with what the reader has found already. The load comes from [prepareBearingMeasure](../../src/internal/motion-measuring/prepareBearingMeasure.ts), which shares it among the contacts through `AutoMovieKinematicsMassSupport`. No branch names a motion, action, character or rig, and no pose is solved.

`src/services/AutoMovieKinematicsLoadReading.test.ts` uses a four-legged rig and a crate on a ground. The case `one standing force answers %i changing bounds across a gravity edit and undo` marks this method. The cases have no run on the present source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. A relation that does not exist or a span outside its interval is answered without a measuring context. A standing force that the reader has proved over a longer span answers a shorter one at once. The named case expects no preparation for an inactive span and one for 8 and 16 bounds.
- Direct calculation: reviewed and applied. A load that stands still is read once, at the begin.
- Solving: reviewed and applied. The unknown is the first second over the bound. It is halved only behind a reading that is over it, and nothing is simulated.
- Decomposition: reviewed and applied. [findLoadOver](../../src/internal/motion-measuring/findLoadOver.ts) supplies the bodies of both frames, the influences and the context's event index to [cutBodies](../../src/internal/motion-measuring/cutBodies.ts). [sourceLoad](../../src/internal/motion-measuring/sourceLoad.ts) uses that same index for measured loads. Both preserve the boundary times of the relation. The index belongs to a single motion. The change has no verification run.
- Bounds: reviewed and applied. The search stops at the tolerance of time or where no second lies between two others. Between the readings `boundForce` bounds the whole load of the borne bodies from their curves.
- Simplification: reviewed and applied. Several bounds share one context, one measure and the proved standing forces. No timing exists for the present source.
- Approximation: reviewed and applied. No curve is fitted. The readings at cuts, between them and at the drawn pictures can miss a short crossing. [findUnproved](../../src/internal/motion-measuring/findUnproved.ts) therefore halves the time before the crossing or the end until the bound holds on each part. The bound counts only where the relation bears alone, because contacts that share a load can also push against each other. Where no bound proves the force, the answer names that time as `unproved`. No case covers this field.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reader holds the context, the measure and the standing forces for all of its questions, and `read` uses the same ones. An edited motion needs a new reader. The named case compares the answers with those of single calls through an edit of gravity and its undo. The search belongs to compiling and checking a motion, and playback does not ask it. There is no global cache.

- satisfied: true

# src/services/AutoMovieKinematicsLoadReading.ts#AutoMovieKinematicsLoadReading.IReader.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

This method answers at one second and side for each relation of the motion, in their order. A relation that does not hold then gives `null`. One that holds and cannot be resolved gives `unknown` with what is missing. [prepareLoads](../../src/internal/motion-measuring/prepareLoads.ts) takes the shares from the bearing measure, so contacts that bear one body together are solved together by their owner. No branch names a motion, action, character or rig.

These cases of `src/services/AutoMovieKinematicsLoadReading.test.ts` mark the limits.

- `an unresolved active occurrence names what is missing and stays inactive outside its interval`
- `repeated statement occurrences with the same address path and different passes resolve distinctly`

The cases have no run on the present source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Without an active relation the intervals alone give the answer. The case `only an active relation needs bearing work on %i reads` expects no read of the staging, the gravity or the tolerance until then.
- Direct calculation: reviewed and applied. Where nothing moves and the supports stay in a phase, [standingLoads](../../src/internal/motion-measuring/standingLoads.ts) reads each phase once and gives copies of its loads.
- Solving: reviewed and applied. The unknowns are the shares of contacts that bear one body together. They are found at one second by the program of `AutoMovieKinematicsMassSupport`. Its bounded solver is built on the first load that needs it.
- Decomposition: reviewed and applied. The activity of a relation, its statement and its load are found apart. Relations that bear the same bodies share one bearing, also where different bodies ask for it. The case `everybody who asks for one of %i stacked groups at an instant shares its load` in `src/internal/motion-measuring/prepareBearingMeasure.test.ts` checks shared identity across different orders, distinct tolerances and a fresh reading. Both the one-group and four-group cases passed in the focused run.
- Bounds: reviewed and applied. A load is read on the side that is asked, so an event does not mix both of its sides.
- Simplification: reviewed and applied. The statement of a relation is looked up once for all seconds. No timing exists for the present source.
- Approximation: reviewed and not applicable. The load follows from the movement and the contacts at that second. Nothing is interpolated between two readings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The first active question builds the context and the measure, and all later ones use them. The case `stationary phase loads reuse the prepared weight and keep each side and returned vector independent` expects no further weighing on later questions and equal answers after an edit and its undo. The vectors are copies, so a caller cannot change what the reader holds. Playback reads the written curves and does not ask for loads. There is no global cache.

- satisfied: true

# src/services/AutoMovieKinematicsLoadReading.ts#AutoMovieKinematicsLoadReading.over

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[findLoadOver](../../src/internal/motion-measuring/findLoadOver.ts) finds the first second at which the force of one relation is greater than a bound. [partTouches](../../src/internal/contact-resting/partTouches.ts) asks it for a contact that ends by its load, and tells `undecided` where the answer has a time without proof. The load comes from the bearing measure and the force bound from the same preparation. No branch names a motion, action, character or rig, and no pose is solved.

These cases of `src/services/AutoMovieKinematicsLoadReading.test.ts` mark the limits.

- `a force that is over its bound from the begin is found there, and one below it nowhere`
- `a missing, mistyped or incomplete relation leaves its load condition untested`

The cases have no run on the present source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. A relation that does not exist or a span outside its interval is answered without a measuring context. [hasStandingLoads](../../src/internal/motion-measuring/hasStandingLoads.ts) proves a constant load before any cut is listed, which the case `a stationary overload needs no cut scan for %i force bounds` counts.
- Direct calculation: reviewed and applied. A load that stands still is read once, at the begin.
- Solving: reviewed and applied. The unknown is the first second over the bound. It is halved only behind a reading that is over it.
- Decomposition: reviewed and applied. The event index of the measurement context supplies the cuts of the bodies behind both frames. Both sides of an inner cut are read. A standing load uses a single reading where the standing test covers the full interval. A changing load can require a support calculation and a crossing search. The index alone proves neither a force nor a crossing.
- Bounds: reviewed and applied. The search stops at the tolerance of time or where no second lies between two others, as the case `a crossing between adjacent seconds is visible on either side of a cut without a stalled midpoint` covers. The proof halves a part down to 1/64 of that tolerance, with at most 512 halvings.
- Simplification: reviewed and applied. The force bound encloses the whole load from the ranges of the curves and solves no share. No timing exists for the present source.
- Approximation: reviewed and applied. No curve is fitted. Readings can miss a short crossing between them, so the force is also bounded over the time before the crossing or the end. Cuts of the bearers divide that time, because the movement is smooth only between them. The bound counts only where the relation bears alone. The rest is named as `unproved` instead of being taken as below the bound. No case covers this field.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call shares its context and measure over all of its readings. A caller with several questions uses the prepared reader, which runs the same search. The case `one standing force answers %i changing bounds across a gravity edit and undo` compares both. Nothing is kept behind the call, and playback does not ask it. There is no global cache.

- satisfied: true

# src/services/AutoMovieKinematicsLoadReading.ts#AutoMovieKinematicsLoadReading.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

This function gives a reader of one motion for callers with many seconds or bounds. [prepareRelationLoads](../../src/internal/motion-measuring/prepareRelationLoads.ts) returns two methods and calculates nothing itself. The [compiler](../../../compiler/src/internal/staging-compilation/registerStaging.ts) hands the prepared reader to whoever asks for the loads of a played staging, and [partTouches](../../src/internal/contact-resting/partTouches.ts) shares one for the bounds of all contacts. No branch names a motion, action, character or rig. The case `prepare builds bearing preparation once across multiple timestamp reads` in `src/services/AutoMovieKinematicsLoadReading.test.ts` marks it, and `src/services/AutoMovieKinematicsLoadReading.stance.test.ts` covers stances on two and four feet. The cases have no run on the present source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Preparing alone reads no relation. The case `only an active relation needs bearing work on %i reads` expects no read of the staging before the first active question.
- Direct calculation: reviewed and not applicable. No number is calculated here.
- Solving: reviewed and not applicable. Nothing is solved here.
- Decomposition: reviewed and applied. Inactive seconds, standing phases and moving seconds are answered by separate paths.
- Bounds: reviewed and not applicable. No search runs here.
- Simplification: reviewed and applied. The context, the statements and the measure are built once for N questions instead of N times.
- Approximation: reviewed and not applicable. No number is interpolated or fitted here.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reader owns all that it prepares, and it goes with its caller. The first active question builds it once. An edited motion needs a new reader, so no answer of the earlier motion remains. The case `stationary phase loads reuse the prepared weight and keep each side and returned vector independent` compares an edit and its undo with fresh readers. Playback prepares no such reader. There is no global cache.

- satisfied: true

# src/services/AutoMovieKinematicsLoadReading.ts#AutoMovieKinematicsLoadReading.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[readRelationLoads](../../src/internal/motion-measuring/readRelationLoads.ts) answers for one second and side through the same reader as `prepare`. It serves a caller with a single question. No branch names a motion, action, character or rig. The case `a dynamic load follows the played side through events, frame reads and seeks` in `src/services/AutoMovieKinematicsLoadReading.test.ts` marks it. It has no run on the present source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. The loads of standing phases are not prepared for a single question. Without an active relation nothing is measured.
- Direct calculation: reviewed and applied. The answer is read at the second itself, without a search over the motion.
- Solving: reviewed and applied. Only the shares of contacts that bear one body together are solved, by `AutoMovieKinematicsMassSupport`.
- Decomposition: reviewed and applied. Relations that bear the same bodies share one bearing, and others do not touch it.
- Bounds: reviewed and applied. The question names its side. A relation that does not hold on it gives `null`.
- Simplification: reviewed and applied. The function has no path of its own beside the prepared reader.
- Approximation: reviewed and not applicable. The load follows from the movement and the contacts at that second.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call shares its measure over all relations and keeps nothing afterwards. A caller with many seconds uses `prepare`. The case `stationary phase loads reuse the prepared weight and keep each side and returned vector independent` compares both. An edited motion is another argument, so no earlier answer remains. Playback does not ask for loads. There is no global cache.

- satisfied: true
