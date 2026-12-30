# src/services/AutoMovieKinematicsMotionPlaying.ts#AutoMovieKinematicsMotionPlaying.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[MotionPlaying.prepare](../../src/services/AutoMovieKinematicsMotionPlaying.ts) forwards the selected body numbers to [prepareMotionReader](../../src/internal/staged-motion/prepareMotionReader.ts). Invalid numbers produce indexed findings alongside the remaining reader. [cutSections](../../src/internal/staged-motion/cutSections.ts) follows holders in reverse order to find dependencies. [playMoment](../../src/internal/staged-motion/playMoment.ts) places the same chains in forward order. [sampleBodies](../../src/internal/staged-motion/sampleBodies.ts) exposes only requested bodies. Neither the declared names nor the number of joints chooses the method.

[Public playback cases](~AutoMovieKinematicsMotionPlaying.test) compare a barrow with two crates and a horse with two riders, three nested holders, free and held velocities and omitted bodies. [Limb playback](~AutoMovieKinematicsMotionPlaying.limb.test) covers follower links. An earlier package check passed 6,391 Kinematics cases before the section and scratch changes. Kinematics still needs independent review and same-revision consumer results for those paths.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

The previous player visited curves of inactive holders and reset every possible placement on each seek. Counts below follow from the new loops. No current work counts have been collected.

- Demand: reviewed and applied. [Preparation](../../src/internal/staged-motion/prepareStagedMotion.ts) assigns slots to roots and detached links in selected orders. [Section views](staged-motion/activeCurves) deduplicate slots. A holder in one order contributes one sweep there and zero outside it. An empty batch allocates no cursor. Without rates [evaluation](../../src/internal/staged-motion/evaluateGroups.ts) writes no derivatives and [loose playback](staged-motion/placeLoose) omits speed output.
- Direct calculation: reviewed and applied. [Root placement](staged-motion/placeRoot) normalizes quaternion cubics, differentiates the normalized attitude and composes the holder velocity. Recorded loose positions and speeds define Hermite pieces. No integration advances the clock.
- Solving: reviewed and inapplicable. The declarations already supply the curves. [TreeSweep](../../src/services/AutoMovieKinematicsTreeSweep.ts) places links from prescribed values without a pose search or simulated response.
- Decomposition: reviewed and applied. [groupCurves](../../src/internal/staged-motion/groupCurves.ts) combines equal knots and pass counts. A view retains the coefficient stride and original cursor index when a neighboring clock drops out. One lookup serves all selected components of that clock.
- Bounds: reviewed and applied. [momentWithin](../../src/internal/staged-motion/momentWithin.ts) selects the inward endpoint. [locatePiece](../../src/internal/staged-motion/locatePiece.ts) and [evaluateGroups](../../src/internal/staged-motion/evaluateGroups.ts) distinguish both sides of an internal knot. A failed adjacent seek uses a checked bucket bracket, widening to the original clock if necessary. An overflowing reciprocal disables bucketing.
- Simplification: reviewed and applied. For W moving columns with A active, a seek avoids W minus A cubic evaluations. An empty clock costs no search. After the initial scratch copy, [playMoment](../../src/internal/staged-motion/playMoment.ts) restores only active terminal slots before evaluating. With S total slots and T active terminal components it avoids S minus T value copies and S rate resets per subsequent rated general seek. The held-piece path clears rates because a later piece can be constant.
- Approximation: reviewed and inapplicable to lookup. The original knots and coefficients decide every sample. There is no time epsilon or resampling. Explicit terminal values override the right side, including at the motion end. Loose points retain their declared Float32 storage.

An earlier selection passed 52 cases in 12 files with 62 unselected. [Reverse seeks](~AutoMovieKinematicsMotionPlaying.test) at 16 and 32 intervals read zero excluded rigs and zero later existence starts. Whole playback read the other rig. These results predate the views. Kinematics must count active columns and resets across mixed clocks, terminal reversals, skipped holders and nested batches.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[prepareMotionReader](../../src/internal/staged-motion/prepareMotionReader.ts) binds one playback and [first-existence lookup](frame-reading/firstExistence). Both read and batch reach [readStagedMotion](../../src/internal/staged-motion/readStagedMotion.ts) and [playMoment](../../src/internal/staged-motion/playMoment.ts) directly. A declared start on an entering body can require one additional right read. It uses the same prepared playback. Only an internal held-frame preparation in [followFrames](../../src/internal/staged-motion/followFrames.ts) requests piece selection at startup and capture. General seeks never enter that branch.

[prepareStagedMotion](../../src/internal/staged-motion/prepareStagedMotion.ts) shares Geometry follower laws once per demanded rig identity. Pose arrays remain separate. Sections with identical order and placement references share the previous view. Scratch depth isolates reentrant calls. A nested batch owns its cursor. No global cache or solve participates.

The earlier rate-edit control in [MotionPlaying.test](../../src/services/AutoMovieKinematicsMotionPlaying.test.ts) retained the old reader and compared both sides of a pause. [Subnormal-clock playback](staged-motion/prepareMotionReader.subnormal.test) covered reverse lookup in the earlier selection. Two earlier audits reported failed contacts, six compilation errors, 39 warnings, zero reader errors and a 10,303.954 degrees/s peak. An earlier capture matched the emitted motion hash and showed a stall followed by 57.66 degrees in 8.31 ms. Compare source knots and emitted motion with single, split, shuffled and reverse reads of the short excursion.

Kinematics must still count zero builds and solves from the first seek and compare results and ordered findings after edits and undo. [repeatSolve](../../src/internal/span-recalling/repeatSolve.ts) checks a compilation prefix through the furthest preview read, including the outgoing piece at a seam in [samePrefix](../../src/internal/span-recalling/samePrefix.ts). [Edit controls](span-recalling/repeatSolve.test) and [decision legs](staging-playing/playLegs.test) need fresh comparison and unaffected-group counts alongside Compiler retention. No current run or independent review is available.

- satisfied: false

# src/services/AutoMovieKinematicsMotionPlaying.ts#AutoMovieKinematicsMotionPlaying.state

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[MotionPlaying.state](../../src/services/AutoMovieKinematicsMotionPlaying.ts) calls [readMotionState](../../src/internal/staged-motion/readMotionState.ts) for a continuation. It returns the nearest endpoint and a range finding for a second outside the motion. An inactive holder relation yields a damaged finding and the world sample. The rule depends on existence and custody, independent of the action and rig. [Continuation cases](~AutoMovieKinematicsMotionPlaying.test) compare held local roots, loose state and relation shares to playback. An earlier package check predates the shared player changes. Current continuation and Compiler results await review.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. [cutSections](../../src/internal/staged-motion/cutSections.ts) selects one order and its active holders. [groupCurves](../../src/internal/staged-motion/groupCurves.ts) takes one piece per selected curve and none from excluded placements. One selected moving root needs its place and attitude.
- Direct calculation: reviewed and applied. [readMotionState](../../src/internal/staged-motion/readMotionState.ts) copies local values from the evaluated slots, divides each quaternion component by its norm and reads each active lead through Geometry.
- Solving: reviewed and inapplicable. A cut has a prescribed state, including rates. No constraint or simulation step remains.
- Decomposition: reviewed and applied. [sampleBodies](../../src/internal/staged-motion/sampleBodies.ts) supplies world samples. Only the active relation list is renumbered. Unread intervals mark partial bodies on the requested side.
- Bounds: reviewed and applied. [momentWithin](../../src/internal/staged-motion/momentWithin.ts) clamps the second to the motion. Sorted disjoint placement lists admit binary search. Overlapping relations retain declaration order.
- Simplification: reviewed and applied. A held root reuses two played curves. Only a negative zero needs the lazy slot membership check to distinguish a constant shortcut from an evaluated cubic. A signed repeat rise can require a direct reread.
- Approximation: reviewed and inapplicable. The selected piece has the original coefficients. No inverse transform reconstructs a held position.

The earlier [phase-selection control](~AutoMovieKinematicsMotionPlaying.test) reported zero unrelated phase reads in a 16-phase motion. Three selected cases passed then. Repeat after the buffer change with both sides of a terminal, active holder edits and restoration.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[readMotionState](../../src/internal/staged-motion/readMotionState.ts) owns one single-moment preparation. Its [playMoment](../../src/internal/staged-motion/playMoment.ts) evaluation returns body poses and leaves the held slots available for copying. The call retains no reader or global result. [Public state cases](~AutoMovieKinematicsMotionPlaying.test) include state transfer, edit and restore and an out-of-range query. The earlier three-case selection predates the changed scratch initialization. Kinematics still needs counts for selected pieces, detached links, follower preparations and zero solves, plus fresh continuation and finding comparisons after undo.

- satisfied: false

# src/services/AutoMovieKinematicsMotionPlaying.ts#AutoMovieKinematicsMotionPlaying.whole

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[MotionPlaying.whole](../../src/services/AutoMovieKinematicsMotionPlaying.ts) delegates to [wholeMotion](../../src/internal/staged-motion/wholeMotion.ts). Geometry expands omitted follower links. Existing body numbers, clocks, events and relation indices stay fixed. [Follower controls](~AutoMovieKinematicsMotionWritingDraft.test) cover two follower layouts, scales 0.05 and 20, and three bodies sharing a pruned rig. Three selected cases previously passed. Playback now shares follower laws separately and requires fresh integration proof.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. [isWhole](../../src/internal/staged-motion/isWhole.ts) compares link counts. A complete motion returns by identity with zero expansions. A required pruned rig has one expansion per distinct reference.
- Direct calculation: reviewed and applied. [wholeMotion](../../src/internal/staged-motion/wholeMotion.ts) copies the old indices and values, assigns minus one to new curve slots and takes rest values from the expanded rig.
- Solving: reviewed and inapplicable. Followers are determined by the rig laws. No additional pose, time or simulation unknown exists.
- Decomposition: reviewed and applied. Bodies share the expanded rig while retaining separate coordinate and rest buffers.
- Bounds: reviewed and applied. Only a rig with an omitted suffix needs extension. Its whole coordinate count bounds both destination arrays.
- Simplification: reviewed and applied. Three bodies with the same pruned rig require one Geometry preparation instead of three. Already complete bodies keep their references.
- Approximation: reviewed and inapplicable. Existing coordinates and curves are copied or referenced directly. Followers use the original laws.

[Shared-rig controls](~AutoMovieKinematicsMotionWritingDraft.test) previously observed equal expansion counts for one and three bodies. Kinematics still needs distinct-rig and mixed-selection counts on this revision.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The expansion map in [wholeMotion](../../src/internal/staged-motion/wholeMotion.ts) lasts for one call. [prepareStagedMotion](../../src/internal/staged-motion/prepareStagedMotion.ts) binds the follower laws for the resulting motion only when requested links or mass need them. [playMoment](../../src/internal/staged-motion/playMoment.ts) evaluates body-specific values and rates with those laws. The historical [whole-rig controls](~AutoMovieKinematicsMotionWritingDraft.test) do not establish zero preparations at first read after this change. Compare expanded and fresh reader results, findings, changed rigs and undo under independent review.

- satisfied: false
