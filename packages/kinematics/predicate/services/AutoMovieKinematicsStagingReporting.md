# src/services/AutoMovieKinematicsStagingReporting.ts#AutoMovieKinematicsStagingReporting.IProps.onCorrections

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

An optional callback of `AutoMovieKinematicsStagingReporting.IProps` that [reportCorrections](../../src/internal/staging-reporting/reportCorrections.ts) calls with the raw differences of the cells and roots (`ICorrectionFacts`), so that a caller can hand them in as `previousCorrections` with the next edition. It contains no motion-, action-, character- or rig-specific logic. The complete differences of a compared span are kept even where only the growth of a base was asked, so an early stop never shortens what is reused.

A root is recognized by the numbers of its curves, now with the value that each holds behind its end. Without it, an edit of that value alone would have been answered with the old difference.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. The callback is called where `"corrections"` was asked or the growth of a base without a stated fade is judged, and not at all where neither runs. The second kind of run stops comparing once every base interval has a witness.
- Direct calculation: reviewed and applied. It hands on facts that `reportCorrections` has already worked out.
- Solving: reviewed and not applicable. Nothing is solved or simulated for it.
- Decomposition: reviewed and applied. The Compiler owns what is kept between editions, and the report itself keeps nothing.
- Bounds: reviewed and not applicable. There is at most one call for each `report`.
- Simplification: reviewed and applied. The keys and maps are built only where `previousCorrections` or `onCorrections` is given.
- Approximation: reviewed and not applicable. A fact is reused only where its seconds, its tolerance and all numbers of both cubics are equal.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The caller owns the facts, and Kinematics has no global cache or `WeakMap` for them. The `stagingCompilation.report` record of the [Compiler](../../../compiler/src/internal/staging-compilation/registerPasses.ts) hands in the facts of the answer before and keeps the new ones by the new answer. An undo therefore finds either equal numbers or a missing key, and a missing key is compared afresh.

- satisfied: true

# src/services/AutoMovieKinematicsStagingReporting.ts#AutoMovieKinematicsStagingReporting.report

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[reportStaging](../../src/internal/staging-reporting/reportStaging.ts) reads a finished `IAutoMovieStagedMotion` against its staging and schedule. It tells of each statement, each limit, each pair, each correction, each removed share and each comfort what the motion shows, without a motion-, action-, character- or rig-specific branch. It takes the reads, measurements, ranges, violations and untested items that the play has already worked out, and calls `AutoMovieKinematicsStatementReads.find` only where no reads are given. The Compiler registers it as the record above, and [reportPlayed](../../src/internal/staging-playing/reportPlayed.ts) calls it.

Each statement answer tells whether a value is met by a bound or by samples. The list of limits holds only what is exceeded, undecided or untested. [Its contract](../../../interface/src/staging/report/IAutoMovieStagingReport.ts) says that an absent limit was kept wherever it was read, which is no proof between those seconds, and names the limits that are read at single seconds. Listing them would call a kept limit a miss for every reader of that list.

A value behind the end of a curve is the held one that playback shows. A coordinate or a root whose played curve differs from the laid one only there is a correction now and was left out before.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. A motion of another staging is refused at once. Corrections, removed shares, comfort and efforts are worked out only where they are asked. Without asked corrections, only bodies with a base that states no fade are compared, only within its interval and only until each has a witness.
- Direct calculation: reviewed and applied. Finished curves and the ranges of the last check are read directly.

[findPassages](../../src/internal/staging-reporting/findPassages.ts) keeps the named links and solids for an explicit part. Only an additional carried body needs a list of every link. The interval still splits when membership changes. A named pair gets a minimum even without overlap. A carried pair contributes only while overlapping.

- Solving: reviewed and not applicable. No pose is solved and nothing is simulated.
- Decomposition: reviewed and applied. The context, the instants, the growth, the shifts and the statements at a second are prepared once and shared by all statements. The contacts of a second are weighed once for all limits of all bodies.
- Bounds: reviewed and applied. Extrema of a cubic between two cuts are exact. Ranges are reused only where the cubics agree, and what lacks an input is told as `untested`. With global clearance, [collectPairFindings](../../src/internal/staging-reporting/collectPairFindings.ts) bounds every cross-body reporting distance by the largest active margin with both drawn offsets, doubled for near reports, or twice the solid slack, whichever is greater. [sweepReportPairs](../../src/internal/staging-reporting/sweepReportPairs.ts) drops only strictly separated projections, extends terrain downward and retains unknown bounds. It restores body and unit order and falls back to streaming if the candidate count exceeds the unit count. Self containment, missing laws and missing solids keep their separate paths.
- Simplification: reviewed and applied. The asked parts are looked up in a set, and statements against which nothing was held share one empty basis.
- Approximation: reviewed and applied. Loads, pulls, strengths, powers, accelerations, braking, turning and rolling are read at single seconds, so a short excess between two of them can go unseen. The contract of the list states it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[reportStaging](../../src/internal/staging-reporting/reportStaging.ts) keeps the lazy piece and influence readers intact when attaching saved ranges. For a passage of two single named parts with no carried additions, [findPassages](../../src/internal/staging-reporting/findPassages.ts) first collects its own findings. [findStatedMeetings](../../src/internal/staging-reporting/findStatedMeetings.ts) then asks the same solid source about the load exemption with the separate zero bound. The report keeps only the resulting intervals and body sets by statement. Group changes and different selections require a separate source.

What the play hands on is read and not worked out again. All shared preparations live in one call, without a global cache or `WeakMap`, and playback never calls the report. The [context](../../src/internal/motion-measuring/createContext.ts) weighs each rig at most once, and the frame readers, the bearing measure and the ties of [answerCoupling](../../src/internal/staging-reporting/answerCoupling.ts) take these weights. An edit or its undo is therefore read from the values that are handed in, and only the facts of the callback above outlive a report.

- satisfied: true
