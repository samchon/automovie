# src/services/AutoMovieKinematicsPhaseCut.ts#AutoMovieKinematicsPhaseCut.bind

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Wraps a `cut` function in a per-leg single-entry memoizer (`src/internal/phase-cut/bindPhases.ts`) that returns the previous `IAutoMovieResolvedSchedule` result object when `staging` structural fields, `seconds`, and `missed` are unchanged. Contains no motion-, action-, character-, or rig-specific branches. Delegates actual phase cutting exclusively to the supplied `answers` callback. Exercised by `a bound phase cut reuses a reading until a clock edit and handles undo` in `src/services/AutoMovieKinematicsPhaseCut.test.ts` (`calls === 1` on hit, same-buffer clock edit recompute, undo parity; previously passed across 935/935 Kinematics files and 6,391/6,391 tests) and `src/internal/phase-cut/bindPhases.test.ts` (`Proxy ownKeysCalls === 0` and `body.pickup` edit/undo parity, previously passed, 7/7 files, 31/31 selected passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

[groupMoments](../../src/internal/phase-cut/groupMoments.ts) preserves a fitting start and end at their exact solved seconds. Otherwise the change from prescribed support to free motion could disappear into an adjacent cut. [bindPhases](../../src/internal/phase-cut/bindPhases.ts) includes the immutable fittings list in the comparison of two bodies.

- Demand: reviewed and applied. Skips calling `cut(props)` completely when `isSame(known.props, props)` returns true, returning the cached answer object directly (`calls === 1` verified in `AutoMovieKinematicsPhaseCut.test.ts`, previously passed across 935/935 Kinematics files and 6,391/6,391 tests).
- Direct calculation: reviewed and applied. Compares `staging.staging` by reference, `seconds` by `Object.is`, and `missed`/`moments`/`bodies`/`statements` via typed field comparators without invoking any solver.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `bind`.
- Decomposition: reviewed and applied. Isolates memoization lifetime to the returned closure (one per leg) while delegating computation to `answers`.
- Bounds: reviewed and not applicable. Exact structural comparison.
- Simplification: reviewed and applied. `src/internal/phase-cut/bindPhases.ts` short-circuits `before === after` and `some === others`, and compares `missed`, `moments`, `bodies` (including optional `pickup`), and `statements` with typed `Object.is` comparators (`isMiss`, `isMoment`, `isBody`, `isStated`) performing zero reflective property enumeration (`src/internal/phase-cut/bindPhases.test.ts` verifies `Proxy ownKeysCalls === 0` and `body.pickup` edit/undo parity, previously passed).
- Approximation: reviewed and not applicable. Exact `Object.is` comparison with defensive `props.seconds.slice()` copy against in-place caller mutation.

The observer does not affect the schedule. [bindPhases](../../src/internal/phase-cut/bindPhases.ts) compares the clock and resolved inputs without calling the observer. On a hit it skips the cut and every insertion. On a miss the current request supplies the callback. `src/internal/phase-cut/bindPhases.test.ts#only distinct inserted phase boundaries charge the caller` expects three calls for the first cut, none for an equal copy and three more after moving the middle instant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stores at most one closure-scoped entry per bound leg (no global cache or `WeakMap`), snapshots `props.seconds.slice()` so same-buffer caller mutation cannot cause stale hits, short-circuits `before === after` and `some === others`, and returns the exact previous result reference on hits with edit and undo parity verified in `AutoMovieKinematicsPhaseCut.test.ts` (earlier results across 935/935 Kinematics files, 6,391/6,391 tests) and `src/internal/phase-cut/bindPhases.test.ts` (`ownKeysCalls === 0` and `body.pickup` edit/undo parity).

- satisfied: true

# src/services/AutoMovieKinematicsPhaseCut.ts#AutoMovieKinematicsPhaseCut.cut

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Groups moments within `staging.staging.tolerance.time`, divides the staging timeline into contiguous constant-relation phases, and audits time-dependent invariants (moment bounds, non-negative intervals, body lifetimes, load shares <= 1, and holder continuity) via `src/internal/phase-cut/cutPhases.ts`. Contains no motion-, action-, character-, or rig-specific branches. `src/services/AutoMovieKinematicsPhaseCut.test.ts` and `src/internal/schedule-setting/cutSchedule.test.ts` test `PERSON_LIFTS_STAGING`, `EXCAVATOR_DIGS_STAGING`, `HORSE_TROTS_STAGING`, 1,000 randomized timelines, 200 tolerance-boundary intervals, statement reordering, 128/256 keyed base/path moments, `#9043` `set` permutations, keyed relation-scalar release controls, and pickup/alias rounding boundaries (`cutPhases.ts` passes `staging.bodies` into `groupMoments.ts`). The Compiler registers it in [registerPasses](../../../compiler/src/internal/staging-compilation/registerPasses.ts), and [cutSchedule](../../src/internal/schedule-setting/cutSchedule.ts) asks it for every timing of a leg.

These cases have not run since [checkSeconds](../../src/internal/phase-cut/checkSeconds.ts) tells a moment outside the staging by an order that infinity passes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Ignores zero-length/never-occurring statements (`holdingBodySpans`, `holdingStatementSpans`) during phase splitting and lifetime/holder audits, preserves exact solved instants for keyed base/path/relation-scalar samples (`the %i adjacent keys of a base and a path keep their own seconds` bounds `moments` getter reads to <= 8 for 128 and 256 keys), `set.from`, and numeric `body.pickup` (#9043), and shares `frameNeedsByStatement` lazily between `checkLifetimes` and `checkHolders`.
- Direct calculation: reviewed and applied. Uses direct sorting/grouping (`groupMoments`), sweep-line phase division (`dividePhases`), and linear checks without iterative solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `cut`.
- Decomposition: reviewed and applied. Separates moment clustering (`groupMoments`), span precomputation (`bodySpans`, `statementSpans`, `holding*Spans`), phase construction (`dividePhases`), and five independent check passes (`checkSeconds`, `checkIntervals`, `checkLifetimes`, `checkLoads`, `checkHolders`).
- Bounds: reviewed and applied. Uses `nearestCut(staging.staging.tolerance.time)` to unify ordinary contact moments within tolerance without chained drift (`a chain of near moments does not grow without end`), while `groupMoments.ts` exempts keyed base/path/relation-scalar samples, `set.from`, and numeric `body.pickup` ownership-transfer instants from tolerance absorption across `nearestCut(time)` (#9043, `a pickup keeps its exact second and aliases across the rounding boundary` in `cutSchedule.test.ts`).
- Simplification: reviewed and applied. Precomputes `bodySpans`, `statementSpans`, `holdingBodySpans`, `holdingStatementSpans`, lazily populates `frameNeedsByStatement`, and `src/internal/phase-cut/cutPhases.ts` avoids spreading five checker result arrays on the clean success path (`groupsOfErrors.every((group) => group.length === 0)` before `.flat()`).
- Approximation: reviewed and not applicable. Exact grouping within `nearestCut` and bit-identical joined timestamps for grouped moments.

[cutPhases](../../src/internal/phase-cut/cutPhases.ts) forwards `onBoundary` to [groupMoments](../../src/internal/phase-cut/groupMoments.ts). It runs immediately before a new group is inserted, including the first and last groups. An alias updates the existing group without a call. `src/internal/phase-cut/bindPhases.test.ts#only distinct inserted phase boundaries charge the caller` gives two names to the middle instant and counts three insertions for the whole interval. The callback supplies no value to the clock.

A moment outside the staging is asked in `what reaches out of the staging holds as far as it goes, and is told`, and a begin that nothing uses in `the pass that only measures the last one of a cycle may lie behind the end`. No case puts a moment exactly one tolerance before the begin or behind the end. None of these has run on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Shares `groups`, span tables, and `frameNeedsByStatement` across all sub-passes inside `cut` without duplicating moment clustering or frame-need extraction, uses no global caches or `WeakMap`, requires zero playback solves, and provides caller-scoped edit/undo reuse via `AutoMovieKinematicsPhaseCut.bind` in [playLeg](../../src/internal/staging-playing/playLeg.ts), one for each leg. `a bound phase cut reuses a reading until a clock edit and handles undo` and the cases of [bindPhases](../../src/internal/phase-cut/bindPhases.test.ts) compare an edit and its undo. They have not run since the cut changed.

- satisfied: true
