# src/services/AutoMovieKinematicsStagingReporting.ts#AutoMovieKinematicsStagingReporting.IProps.onCorrections

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

An optional callback of `AutoMovieKinematicsStagingReporting.IProps` that [reportCorrections](../../src/internal/staging-reporting/reportCorrections.ts) calls with the raw differences of the cells and roots (`ICorrectionFacts`), so that a caller can hand them in as `previousCorrections` with the next edition. It contains no motion-, action-, character- or rig-specific logic. The complete differences of a compared span are kept even where only the growth of a base was asked, so an early stop never shortens what is reused.

A root is recognized by the numbers of its curves, now with the value that each holds behind its end. Without it, an edit of that value alone would have been answered with the old difference. No case edits only a held end. The [control](../../src/services/AutoMovieKinematicsStagingReporting.test.ts) `onCorrections and previousCorrections reuse excursion facts with zero calls when unused and preserve edit/restore parity` passed in the focused selection.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. The callback is called where `"corrections"` was asked or the growth of a base without a stated fade is judged, and not at all where neither runs. The second kind of run stops comparing once every base interval has a witness.
- Direct calculation: reviewed and applied. It hands on facts that `reportCorrections` has already worked out.
- Solving: reviewed and not applicable. Nothing is solved or simulated for it.
- Decomposition: reviewed and applied. The Compiler owns what is kept between editions, and the report itself keeps nothing.
- Bounds: reviewed and not applicable. There is at most one call for each `report`.
- Simplification: reviewed and applied. The keys and maps are built only where `previousCorrections` or `onCorrections` is given.
- Approximation: reviewed and not applicable. A fact is reused only where its seconds, its tolerance and all numbers of both cubics are equal.

The counts of calls and comparisons in the [report cases](../../src/internal/staging-reporting/reportStaging.test.ts) and in `reuses raw cell excursions on held-only edits with zero root isolation and on single-knot edits within two adjacent cells` ([reportCorrections](../../src/internal/staging-reporting/reportCorrections.test.ts)) have no result on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The caller owns the facts, and Kinematics has no global cache or `WeakMap` for them. The `stagingCompilation.report` record of the [Compiler](../../../compiler/src/internal/staging-compilation/registerPasses.ts) hands in the facts of the answer before and keeps the new ones by the new answer. An undo therefore finds either equal numbers or a missing key, and a missing key is compared afresh.

No named case edits and restores a staging through the Compiler record.

- satisfied: true

# src/services/AutoMovieKinematicsStagingReporting.ts#AutoMovieKinematicsStagingReporting.report

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[reportStaging](../../src/internal/staging-reporting/reportStaging.ts) reads a finished `IAutoMovieStagedMotion` against its staging and schedule. It tells of each statement, each limit, each pair, each correction, each removed share and each comfort what the motion shows, without a motion-, action-, character- or rig-specific branch. It takes the reads, measurements, ranges, violations and untested items that the play has already worked out, and calls `AutoMovieKinematicsStatementReads.find` only where no reads are given. The Compiler registers it as the record above, and [reportPlayed](../../src/internal/staging-playing/reportPlayed.ts) calls it.

Each statement answer tells whether a value is met by a bound or by samples. The list of limits holds only what is exceeded, undecided or untested. [Its contract](../../../interface/src/staging/report/IAutoMovieStagingReport.ts) says that an absent limit was kept wherever it was read, which is no proof between those seconds, and names the limits that are read at single seconds. Listing them would call a kept limit a miss for every reader of that list.

A value behind the end of a curve is the held one that playback shows. A coordinate or a root whose played curve differs from the laid one only there is a correction now and was left out before.

The [public](../../src/services/AutoMovieKinematicsStagingReporting.test.ts) and [internal](../../src/internal/staging-reporting/reportStaging.test.ts) cases cover paths, headings, ranges, balance, wishes, untested moments and the growth of a base on slides, hinges, chains, followers and a boom. None has a limit that is crossed only by a held end, or a correction only there. Only the correction reuse case was in the focused selection.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. A motion of another staging is refused at once. Corrections, removed shares, comfort and efforts are worked out only where they are asked. Without asked corrections, only bodies with a base that states no fade are compared, only within its interval and only until each has a witness.
- Direct calculation: reviewed and applied. Finished curves and the ranges of the last check are read directly.
- Solving: reviewed and not applicable. No pose is solved and nothing is simulated.
- Decomposition: reviewed and applied. The context, the instants, the growth, the shifts and the statements at a second are prepared once and shared by all statements. The contacts of a second are weighed once for all limits of all bodies.
- Bounds: reviewed and applied. Extrema of a cubic between two cuts are exact. Ranges are reused only where the cubics agree, and what lacks an input is told as `untested`.
- Simplification: reviewed and applied. The asked parts are looked up in a set, and statements against which nothing was held share one empty basis.
- Approximation: reviewed and applied. Loads, pulls, strengths, powers, accelerations, braking, turning and rolling are read at single seconds, so a short excess between two of them can go unseen. The contract of the list states it.

The work counts, statements without a time, open limits and paths without a measurable direction have no result on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

What the play hands on is read and not worked out again. All shared preparations live in one call, without a global cache or `WeakMap`, and playback never calls the report. The [context](../../src/internal/motion-measuring/createContext.ts) weighs each rig at most once, and the frame readers, the bearing measure and the ties of [answerCoupling](../../src/internal/staging-reporting/answerCoupling.ts) take these weights. No case counts them. An edit or its undo is therefore read from the values that are handed in, and only the facts of the callback above outlive a report. The case for a correction edit and its undo passed.

- satisfied: true
