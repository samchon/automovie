# src/services/AutoMovieKinematicsPhaseCut.ts#AutoMovieKinematicsPhaseCut.bindAttachments

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[buildAttachmentRelations](../../../compiler/src/internal/session/part-model/buildAttachmentRelations.ts) gives repeated ordered support and base port occurrences a common key and each relation a separate id. [registerPasses](../../../compiler/src/internal/staging-compilation/registerPasses.ts) supplies that edition's pairs to [bindAttachments](../../src/services/AutoMovieKinematicsPhaseCut.ts). A returning tool and a remounted panel both use the same resolved clock in [cutPhases](../../src/internal/phase-cut/cutPhases.ts). [checkHolders](../../src/internal/phase-cut/checkHolders.ts) admits the gap only for a matching release at the last covered endpoint, a declared beginning or independent movement. The pair rule requires a root frame relation leading its second body, excludes single instants and checks the named base and frame dependencies. No pose, velocity or approach is invented.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Reviewed and applied. Empty input returns the original cut. Each supplied row otherwise causes one insertion in the local index in [bindAttachments](../../src/services/AutoMovieKinematicsPhaseCut.ts).
- Direct calculation: Reviewed and applied. [checkHolders](../../src/internal/phase-cut/checkHolders.ts) compares resolved group numbers directly, without resolving symbolic references twice.
- Solving: Reviewed and inapplicable. All group times are inputs to the holder check.
- Decomposition: Reviewed and applied. The id index is shared for one play. Each body's release sweep has its own pair and return maps.
- Bounds: Reviewed and applied. For n rows the index holds at most n entries. Following holder sorting, each of h spans of one body contributes at most one release update and one return update, plus the frame dependency reads.
- Simplification: Reviewed and applied. The greatest prior endpoint per pair suffices because an earlier release cannot explain a gap after a later holder. Tied starts share one maximum. Duplicate ids lose their eligibility.
- Approximation: Reviewed and inapplicable. Keys and group indices use exact comparisons. [groupMoments](../../src/internal/phase-cut/groupMoments.ts) owns the preexisting time grouping.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[stagePartScene](../../../compiler/src/internal/session/part-model/stagePartScene.ts) passes generated metadata alongside the staging. [registerStaging](../../../compiler/src/internal/staging-compilation/registerStaging.ts) retains it for replay and compares the pair lists before lending the previous play. [registerPasses](../../../compiler/src/internal/staging-compilation/registerPasses.ts) binds once per service set. Repeated cuts use that closure, including after a clock change. [bindPhases](../../src/internal/phase-cut/bindPhases.ts) snapshots seconds and compares missed readings and staging inputs before returning the previous schedule with its findings. A changed or restored list that differs from the preceding edition gets its own binding. The result is a compilation schedule, with no pair lookup in playback or global mutable index.

- satisfied: true

# src/services/AutoMovieKinematicsPhaseCut.ts#AutoMovieKinematicsPhaseCut.IProps.onBoundary

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[PhaseCut.cut](../../src/services/AutoMovieKinematicsPhaseCut.ts) accepts a caller's optional boundary observer. [cutPhases](../../src/internal/phase-cut/cutPhases.ts) gives it to [groupMoments](../../src/internal/phase-cut/groupMoments.ts), which alone decides when a new group starts. [Compiler registerPasses](../../../compiler/src/internal/staging-compilation/registerPasses.ts) charges the boundaries budget first, then forwards the observer. Without a debit function it registers the public cut directly. Neither callback supplies a time or changes the grouping rule. This applies equally to named instants without bodies and to a staged machine.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Only a new group calls the observer, immediately before insertion. An alias, a moment outside the grouping window or an answer reused by [bindPhases](../../src/internal/phase-cut/bindPhases.ts) causes no call.
- Direct calculation: reviewed and applied. The existing insertion branch in [groupMoments](../../src/internal/phase-cut/groupMoments.ts) emits one event. No second pass counts the boundaries.
- Solving: reviewed and inapplicable. The input clock has already been solved.
- Decomposition: reviewed and applied. Kinematics selects the group. Compiler owns the debit and forwards the caller's observer only if the debit returns.
- Bounds: reviewed and applied. Each ordered moment starts at most one group. The number of notifications cannot exceed the number of eligible moments.
- Simplification: reviewed and applied. The insertion itself triggers the observer once. A reused answer triggers no insertion.
- Approximation: reviewed and inapplicable. The count uses the actual insertion after tolerance and keyed-time decisions. It estimates no numerical result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[playLeg](../../src/internal/staging-playing/playLeg.ts) binds the phase cutter for the leg. [bindPhases](../../src/internal/phase-cut/bindPhases.ts) runs the cut before replacing the completed entry. Its saved props include a copy of the seconds and omit `onBoundary`. Changing the observer alone requires no new cut. An exception during insertion leaves the previous completed entry in place. A hit replays neither a debit nor an observer notification. Playback reads the schedule.

- satisfied: true

# src/services/AutoMovieKinematicsPhaseCut.ts#AutoMovieKinematicsPhaseCut.bind

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[bindPhases](../../src/internal/phase-cut/bindPhases.ts) calls the cutter with the current observer before replacing its remembered result. The snapshot copies the seconds and leaves out `onBoundary`. If the observer throws, the previous complete result remains available. A hit does not repeat notifications or retain the previous observer through the saved props. An observer may already have seen a prefix of an interrupted attempt. Reusing a complete answer cannot undo those side effects.

Wraps a `cut` function in a per-leg single-entry memoizer (`src/internal/phase-cut/bindPhases.ts`) that returns the previous `IAutoMovieResolvedSchedule` result object when `staging` structural fields, `seconds`, and `missed` are unchanged. Contains no motion-, action-, character-, or rig-specific branches. Delegates actual phase cutting exclusively to the supplied `answers` callback.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

[groupMoments](../../src/internal/phase-cut/groupMoments.ts) preserves a fitting start and end at their exact solved seconds. Otherwise the change from prescribed support to free motion could disappear into an adjacent cut. [bindPhases](../../src/internal/phase-cut/bindPhases.ts) includes the immutable fittings list in the comparison of two bodies.

- Demand: reviewed and applied. Skips calling `cut(props)` completely when `isSame(known.props, props)` returns true, returning the cached answer object directly.
- Direct calculation: reviewed and applied. Compares `staging.staging` by reference, `seconds` by `Object.is`, and `missed`/`moments`/`bodies`/`statements` via typed field comparators without invoking any solver.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `bind`.
- Decomposition: reviewed and applied. Isolates memoization lifetime to the returned closure (one per leg) while delegating computation to `answers`.
- Bounds: reviewed and not applicable. Exact structural comparison.
- Simplification: reviewed and applied. `src/internal/phase-cut/bindPhases.ts` short-circuits `before === after` and `some === others`, and compares `missed`, `moments`, `bodies` (including optional `pickup`), and `statements` with typed `Object.is` comparators (`isMiss`, `isMoment`, `isBody`, `isStated`) performing zero reflective property enumeration.
- Approximation: reviewed and not applicable. Exact `Object.is` comparison with defensive `props.seconds.slice()` copy against in-place caller mutation.

The observer does not affect the schedule. [bindPhases](../../src/internal/phase-cut/bindPhases.ts) compares the clock and resolved inputs without calling the observer. On a hit it skips the cut and every insertion. On a miss the current request supplies the callback.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The leg retains one completed answer. Copying the seconds keeps changes to a reused numeric buffer visible. Equality includes the staging declaration, missed entries and resolved moments, bodies and statements. A miss replaces the previous answer only after the cutter returns. Undo can require another cut. A hit returns the saved answer without invoking the observer.

- satisfied: true

# src/services/AutoMovieKinematicsPhaseCut.ts#AutoMovieKinematicsPhaseCut.cut

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Groups moments within `staging.staging.tolerance.time`, divides the staging timeline into contiguous constant-relation phases, and audits time-dependent invariants (moment bounds, non-negative intervals, body lifetimes, load shares <= 1, and holder continuity) via `src/internal/phase-cut/cutPhases.ts`. Contains no motion-, action-, character-, or rig-specific branches. The Compiler registers it in [registerPasses](../../../compiler/src/internal/staging-compilation/registerPasses.ts), and [cutSchedule](../../src/internal/schedule-setting/cutSchedule.ts) asks it for every timing of a leg.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Ignores zero-length/never-occurring statements (`holdingBodySpans`, `holdingStatementSpans`) during phase splitting and lifetime/holder audits, preserves exact solved instants for keyed base/path/relation-scalar samples, `set.from`, and numeric `body.pickup` (#9043), and shares `frameNeedsByStatement` lazily between `checkLifetimes` and `checkHolders`.
- Direct calculation: reviewed and applied. Uses direct sorting/grouping (`groupMoments`), sweep-line phase division (`dividePhases`), and linear checks without iterative solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `cut`.
- Decomposition: reviewed and applied. Separates moment clustering (`groupMoments`), span precomputation (`bodySpans`, `statementSpans`, `holding*Spans`), phase construction (`dividePhases`), and five independent check passes (`checkSeconds`, `checkIntervals`, `checkLifetimes`, `checkLoads`, `checkHolders`).
- Bounds: reviewed and applied. Uses `nearestCut(staging.staging.tolerance.time)` to unify ordinary contact moments within tolerance without chained drift, while `groupMoments.ts` exempts keyed base/path/relation-scalar samples, `set.from`, and numeric `body.pickup` ownership-transfer instants from tolerance absorption across `nearestCut(time)`.
- Simplification: reviewed and applied. Precomputes `bodySpans`, `statementSpans`, `holdingBodySpans`, `holdingStatementSpans`, lazily populates `frameNeedsByStatement`, and `src/internal/phase-cut/cutPhases.ts` avoids spreading five checker result arrays on the clean success path (`groupsOfErrors.every((group) => group.length === 0)` before `.flat()`).
- Approximation: reviewed and not applicable. Exact grouping within `nearestCut` and bit-identical joined timestamps for grouped moments.

[cutPhases](../../src/internal/phase-cut/cutPhases.ts) forwards `onBoundary` to [groupMoments](../../src/internal/phase-cut/groupMoments.ts). It runs immediately before a new group is inserted, including the first and last groups. An alias updates the existing group without a call. The callback supplies no value to the clock.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Shares `groups`, span tables, and `frameNeedsByStatement` across all sub-passes inside `cut` without duplicating moment clustering or frame-need extraction, uses no global caches or `WeakMap`, requires zero playback solves, and provides caller-scoped edit/undo reuse via `AutoMovieKinematicsPhaseCut.bind` in [playLeg](../../src/internal/staging-playing/playLeg.ts), one for each leg.

- satisfied: true
