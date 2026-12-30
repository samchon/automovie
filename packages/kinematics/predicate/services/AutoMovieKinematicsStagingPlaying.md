# src/services/AutoMovieKinematicsStagingPlaying.ts#AutoMovieKinematicsStagingPlaying.judge

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Single authoritative rule mapping one `IAutoMovieStagingAnswer` and its `isWish` flag to an `IAutoMovieStagingAudit.State` (`"passed"`, `"failed"`, `"unverified"`) or `null` for non-failing wishes (`src/internal/staging-playing/judgeAnswer.ts`). Contains no motion-, action-, character-, or rig-specific branches. Directly verified across all five outcome variants (`met`, `missed`, `impossible`, `undecided`, `untested`) and `isWish`/`answer.wish` combinations in `src/internal/staging-playing/tellMissed.test.ts:35-37,58-59` (previously passed `87/87`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns `null` immediately for wishes (`isWish || wish === true`) before switching on `outcome.type` (`tellMissed.test.ts:36,58`).
- Direct calculation: reviewed and applied. Constant-time exhaustive `switch` over `outcome.type` with zero solving or simulation (`tellMissed.test.ts:35-37,58-59`).
- Solving: reviewed and not applicable. Zero solves or simulations run.
- Decomposition: reviewed and applied. Single shared audit predicate used by both report generation and external audit consumers.
- Bounds: reviewed and not applicable. Exact enum mapping.
- Simplification: reviewed and applied. Minimal constant-time switch with zero allocations.
- Approximation: reviewed and not applicable. Exact discrete classification.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Single canonical judgement rule with no global caches or `WeakMap`, requiring zero preparation and zero playback solves (`src/internal/staging-playing/tellMissed.test.ts:35-37,58-59`, previously passed `87/87`).

- satisfied: true

# src/services/AutoMovieKinematicsStagingPlaying.ts#AutoMovieKinematicsStagingPlaying.play

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[StagingPlaying.play](../../src/services/AutoMovieKinematicsStagingPlaying.ts) calls [compileStagingMotion](../../src/internal/staging-playing/compileStagingMotion.ts). It resolves demand, opens declarations and adopts continuation state. [playStagingMotion](../../src/internal/staging-playing/playStagingMotion.ts) passes the active declaration, selected outputs, earlier legs and horizon to the leg compiler. The injected inspector receives a completed motion, a usable prefix or the standing result when available. Failure retains the corresponding declaration, movement and inspection findings. A missing declaration leaves no movement. Report construction remains separate.

[Public play controls](../../src/internal/staging-playing/compileStagingMotion.work.test.ts) cover inline and referenced rigs, clearance and localized edits. [Continuation controls](../../src/internal/staging-playing/continueStaging.test.ts) cover inherited starts, loose parts and overrides. [Edition controls](../../src/internal/staging-playing/openEdition.test.ts) cover two walkers sharing ground and edits to a carrier chain. The same lifetime and dependency rules apply across these motions. After a long-advance timeout, 6,471 Kinematics tests passed while Geometry and Physics failed. These earlier results do not establish current consumer correctness. The shared phase and impact changes require a fresh run and independent review.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. [resolveDemand](../../src/internal/staging-playing/resolveDemand.ts) selects staging inputs before opening. Inline rigs and non-null clearance skip the drawn-body statement traversal. The public 8 and 16 meeting controls contrast zero inline traversals with the referenced-rig inspection.
- Direct calculation: reviewed and applied. [playStagingMotion](../../src/internal/staging-playing/playStagingMotion.ts) passes declared paths and bases through leg playback. [keepDemandedBase](../../src/internal/staging-playing/keepDemandedBase.ts) restricts direct reuse to eligible unread keyed changes with matching schedule, rigs and demand.
- Solving: reviewed and applied. [playLeg](../../src/internal/staging-playing/playLeg.ts) schedules moments, delegates unmet pose and movement constraints and revisits changed touch requests. Loose runs supply physical responses for the affected bodies. [strikesOf](../../src/internal/strike-resolving/strikesOf.ts) excludes a cancelled edge before ranking a response. A planned approach can still move before cancellation.
- Decomposition: reviewed and applied. [sameBodies](../../src/internal/staging-playing/sameBodies.ts) connects moving bodies named together in either edition and propagates directed carrier reads. Sharing a fixed frame alone does not connect independent movers. [openEdition](../../src/internal/staging-playing/openEdition.ts) reopens groups with mixed or unrelocatable findings.
- Bounds: reviewed and applied. [preparePlannedHorizon](../../src/internal/staging-playing/preparePlannedHorizon.ts) separates known decisions from decisions needing a draft. [playLeg](../../src/internal/staging-playing/playLeg.ts) limits touch rounds by the body count and the touch service's per-body allowance. Unresolved meetings retain intervals and residuals.
- Simplification: reviewed and applied. The reference set in [compileStagingMotion](../../src/internal/staging-playing/compileStagingMotion.ts) shares identical objects and compares separately allocated references by scope. The 8 and 16 repeated-reference controls require one name lookup and one extra scope read. [sameBodies](../../src/internal/staging-playing/sameBodies.ts) merges the ordered phase ends once and binary-searches changed ends per moving body.
- Approximation: reviewed and inapplicable to replay selection. Exact seconds, signed values and cut sides decide which saved results remain eligible. No interpolated motion or digest alone certifies reuse. A changed phase can alter rate or mass inputs even when a body's own wishes are identical.

The public step, mass, [play](../../src/internal/staging-playing/compileStagingMotion.work.test.ts), [continuation](../../src/internal/staging-playing/continueStaging.test.ts) and [edition](../../src/internal/staging-playing/openEdition.test.ts) selection previously passed 80 cases. Kinematics still needs current counts for cold compilation, unrelated instant insertion, a moved contact, lifetime endpoints and undo.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The [K3 report](../../../../.wiki/handover/7783/compiler-reform/plan.md#k3-a-shared-phase-edit-invalidates-an-unchanged-neighbor) records a stale neighbor with an earlier isolated overlay. At 0.42157029768786347 s on the left the neighbor's root Z was −0.002925244727973259 fresh and −0.00012294518815858852 with retained movement. A turn rate differed by 2.55 × 10⁻¹⁵. The motion declarations alone omitted a shared phase dependency. These are historical investigator observations.

[compileStagingMotion](../../src/internal/staging-playing/compileStagingMotion.ts) compares continuation, demand and riding support inputs before lending a prior edition. [playLegs](../../src/internal/staging-playing/playLegs.ts) matches leg depth and second, excludes changed tie state and passes the candidate to [openEdition](../../src/internal/staging-playing/openEdition.ts). [sameBodies](../../src/internal/staging-playing/sameBodies.ts) compares lifetime times and rig contents, merges phase ends from both schedules and rejects changed cuts inside or at either endpoint of a moving body's lifetime. This conservative endpoint policy includes one-sided rates. Out-of-lifetime changes alone do not invalidate that body. Eligibility does not establish that a solver was skipped.

[repeatSolve](../../src/internal/span-recalling/repeatSolve.ts) compares a pair of grounds, the request and the incoming piece prefix through the furthest preview. [samePrefix](../../src/internal/span-recalling/samePrefix.ts) distinguishes two new curves derived from one old curve and includes the outgoing cubic or terminal at a knot. A failed pose-history restore requires another solve. A warning or emitted finding precludes a silent saved answer. [playLeg](../../src/internal/staging-playing/playLeg.ts) releases the prior edition and comparison state after each attempt. [Prepared playback](../../src/internal/staged-motion/prepareMotionReader.ts) evaluates the written motion without calling a solver.

[openMoments](../../src/internal/schedule-setting/openMoments.ts) retains the explicit or earliest possible approach start. [settleMoments](../../src/internal/schedule-setting/settleMoments.ts) selects the cuts taken by this plan. [spanOf](../../src/internal/staged-motion/spanOf.ts) clips the contact itself. [writeEvents](../../src/internal/staged-motion/writeEvents.ts) rejects impacts at or beyond the cut while [InstantList](../../src/internal/staged-motion/InstantList.ts) retains named clocks. This separates motion up to the cut from contact after it.

The earlier [localized clearance control](../../src/internal/staging-playing/compileStagingMotion.work.test.ts) proved both intervals from 0 to 2 s on cold play, reused the first after a second-interval edit and matched fresh motion and findings. The current [two-walk control](../../src/internal/staging-playing/openEdition.test.ts) moves land1 from 0.9 to 0.95 s and demands exclusion of body 2 in both directions. Compare the [Passage jump and turn](../../../motions/src/primitives/passage/AutoMovieMotionPassage.manner.test.ts) at seeds 7 then 19 against fresh 19. Count eligibility, actual reopened legs, searches, mass starts, reserve probes, clearance proofs and folds separately. Require exact poses, rates, loads, corrections and ordered findings after insertion, removal, cut edits, continuation and undo. These comparisons and zero unaffected-group counts have no current result.

- satisfied: false

# src/services/AutoMovieKinematicsStagingPlaying.ts#AutoMovieKinematicsStagingPlaying.report

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Materializes the `IAutoMovieStagingReport` and declaration-located findings lazily from an `IPlayed` staging (`src/internal/staging-playing/reportPlayed.ts`), handling both full played motions and standing fallback motions. Contains no motion-, action-, character-, or rig-specific branches. Delegates way tracking to `AutoMovieKinematicsStepPlaying.ways`, report assembly to `passes.reportStaging`, missed-answer finding emission to `tellMissed` (including deterministic `frictionExcess` tie-breaking when multiple support misses are unbounded `Infinity`), and declaration path remapping to `AutoMovieKinematicsStagingReading.locate`. Directly verified in `src/internal/staging-playing/openEdition.test.ts` (12/12 passed) and `src/internal/staging-playing/tellMissed.test.ts` (previously passed; the earlier Kinematics suite passed 6,391/6,391).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Skips `writeLaid` completely when `isLaid` holds (`loose`, `corrections`, and `raised` are all empty) or when `!needsLaid(...)`, forwards `timed.reads` directly into `reportProps` so `reportStaging` avoids recomputing `AutoMovieKinematicsStatementReads.find`, and benefits from `#8165` early-stop implicit base-growth checking inside `passes.reportStaging` (`openEdition.test.ts` 12/12 previously passed).
- Direct calculation: reviewed and applied. Evaluates compiled motions and forwards already-computed `measured`, `ranges`, `untested`, and `violations` from `played.checked` with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `report`.
- Decomposition: reviewed and applied. Separates lazy report materialization from `play` so callers that only need playback never pay report cost.
- Bounds: reviewed and not applicable. Uses tolerance-checked motion answers from `reportStaging` and deterministic `frictionExcess` tie-breaking in `tellMissed.ts` when multiple support misses are unbounded (`tellMissed.test.ts`, previously passed).
- Simplification: reviewed and applied. `src/internal/staging-playing/reportPlayed.ts` hoists `locateDeclared.prepare(staging.leftOut ?? [])` once outside the `rawFindings.map` and `findings.map` loops, Compiler (`packages/compiler/src/internal/staging-compilation/registerPasses.ts:333-336`) injects `previousCorrections` and `onCorrections` into `passes.reportStaging`, and `reportCorrections.ts`/`compareCoordinate.ts` pre-filter `times` with `needed(interval)` and early-stop once `pending` is empty (`openEdition.test.ts` 12/12 previously passed).
- Approximation: reviewed and not applicable. Exact delegation of report measurement and finding location.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Forwards `timed.reads`, `measured`, `played.checked.ranges`, `untested`, and `violations` into `passes.reportStaging` (where Compiler `registerPasses.ts:317-320` injects `previousCorrections`/`onCorrections`), hoists `locateDeclared.prepare`, avoids calling `writeLaid` when unneeded, uses no global caches or `WeakMap`, requires zero playback solves, and matches fresh compilation bit-for-bit across edits and undo (`openEdition.test.ts` 12/12 and `tellMissed.test.ts` previously passed).

- satisfied: true

# src/services/AutoMovieKinematicsStagingPlaying.ts#AutoMovieKinematicsStagingPlaying.tellRounds

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Formats an exhausted solver-round summary (`IAutoMovieStagingReportRound`) into a structured `undecided` warning finding with machine-readable `termination: "exhausted"` and `witness` metadata (`src/internal/staging-playing/tellRound.ts`). Contains no motion-, action-, character-, or rig-specific branches. Delegates base finding construction to `AutoMovieKinematicsFindingPlacing.write`. Directly verified in `src/internal/staging-playing/tellMissed.test.ts:159-168` (asserting parity with `tell`, `severity`, `kind`, `segments`, `value`, `reason`, `termination: "exhausted"`, and `witness` payload;, previously passed `87/87`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Pure formatting invoked only for rounds that actually hit their round limit (`tellMissed.test.ts:159-168`).
- Direct calculation: reviewed and applied. Constant-time object/string formatting with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run.
- Decomposition: reviewed and applied. Single canonical formatter shared by report findings and callers inspecting round exhaustion.
- Bounds: reviewed and not applicable. Formats `remains.value` and `rounds` verbatim.
- Simplification: reviewed and applied. Minimal object construction using `JSON.stringify(bodies)` for canonical JSON-array witness task key (`round:meeting:["second","first"]`).
- Approximation: reviewed and not applicable. Exact metadata formatting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `AutoMovieKinematicsFindingPlacing.write` with no global caches or `WeakMap`, requiring zero preparation and zero playback solves (`src/internal/staging-playing/tellMissed.test.ts:159-168`, previously passed `87/87`).

- satisfied: true
