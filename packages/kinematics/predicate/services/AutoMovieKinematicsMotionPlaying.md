# src/services/AutoMovieKinematicsMotionPlaying.ts#AutoMovieKinematicsMotionPlaying.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[MotionPlaying.prepare](../../src/services/AutoMovieKinematicsMotionPlaying.ts) forwards the selected body numbers to [prepareMotionReader](../../src/internal/staged-motion/prepareMotionReader.ts). Invalid numbers produce indexed findings alongside the remaining reader. [cutSections](../../src/internal/staged-motion/cutSections.ts) follows holders in reverse order to find dependencies. [playMoment](../../src/internal/staged-motion/playMoment.ts) places the same chains in forward order. [sampleBodies](../../src/internal/staged-motion/sampleBodies.ts) exposes only requested bodies. Neither the declared names nor the number of joints chooses the method.

[AutoMovieKinematicsMotionPlaying.test.ts](../../src/services/AutoMovieKinematicsMotionPlaying.test.ts) covers unlike bodies in `a barrow rolls 3 m on its wheel with two crates in its tray, and a horse with two riders goes by the same data`, nested holders in `a held body stands in its holder where its curve says, three holders deep` and selection in `a choice of bodies gives the numbers of the whole, and an array belongs to who read it`. [AutoMovieKinematicsMotionPlaying.limb.test.ts](../../src/services/AutoMovieKinematicsMotionPlaying.limb.test.ts) covers follower links in `an arm keeps its elbow and rigid grip through the transfer and the tail`.

The selected barrow, horse, three-holder chain, body selection and arm transfer cases passed with section-specific clocks and reused scratch arrays.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. [prepareStagedMotion](../../src/internal/staged-motion/prepareStagedMotion.ts) assigns slots to roots and detached links in selected orders. [activeCurves](../../src/internal/staged-motion/activeCurves.ts) deduplicates the slots of a section. A holder in one order contributes one sweep there and zero outside it. An empty batch allocates no cursor. Without rates [evaluateGroups](../../src/internal/staged-motion/evaluateGroups.ts) writes no derivatives and [placeLoose](../../src/internal/staged-motion/placeLoose.ts) omits speed output.
- Direct calculation: reviewed and applied. [placeRoot](../../src/internal/staged-motion/placeRoot.ts) normalizes quaternion cubics, differentiates the normalized attitude and composes the holder velocity. Recorded loose positions and speeds define Hermite pieces. No integration advances the clock.
- Solving: reviewed and inapplicable. The declarations already supply the curves. [TreeSweep](../../src/services/AutoMovieKinematicsTreeSweep.ts) places links from prescribed values without a pose search or simulated response.
- Decomposition: reviewed and applied. [groupCurves](../../src/internal/staged-motion/groupCurves.ts) combines equal knots and pass counts. A view retains the coefficient stride and original cursor index when a neighboring clock drops out. One lookup serves all selected components of that clock.
- Bounds: reviewed and applied. [momentWithin](../../src/internal/staged-motion/momentWithin.ts) selects the inward endpoint. [locatePiece](../../src/internal/staged-motion/locatePiece.ts) and [evaluateGroups](../../src/internal/staged-motion/evaluateGroups.ts) distinguish both sides of an internal knot. A failed adjacent seek uses a checked bucket bracket, widening to the original clock if necessary. An overflowing reciprocal disables bucketing.
- Simplification: reviewed and applied. A section with A active columns among W reads four coefficients per active column, saving 4 × (W − A) reads. [playMoment](../../src/internal/staged-motion/playMoment.ts) returns reusable scratch arrays with only the applied terminal slots restored. A one-moment reader leaves them intact for the continuation. A held piece can change from moving to constant, so its rates are cleared before the next evaluation.
- Approximation: reviewed and inapplicable to lookup. The original knots and coefficients decide every sample. There is no time epsilon or resampling. Explicit terminal values override the right side, including at the motion end. Loose points retain their declared Float32 storage. [followGrip](../../src/internal/staged-motion/followGrip.ts) measures a cord by rest length with Geometry's `hypot`, because the host's own function can round differently between hosts.

The numeric oracles are `each value and rate is that of its polynomial, from both sides of each knot and outside`, `forward, backward and split reads preserve moving roots and signed rates across a short excursion` (57.66 degrees in 8.313 ms) and `velocities are the slopes of the frames, free and held, on three unlike rigs` in [AutoMovieKinematicsMotionPlaying.test.ts](../../src/services/AutoMovieKinematicsMotionPlaying.test.ts). There `reverse seeks use adjacent pieces and skip excluded rigs across %i intervals` bounds the piece reads at 16 and 32 intervals and demands zero reads of the excluded rig.

In [cutSections.test.ts](../../src/internal/staged-motion/cutSections.test.ts), `a reverse seek reads only active columns and restores only applied terminals` counts coefficient reads on both sides of holder changes and compares the selected body with full playback. The outgoing terminal restores three slots. Four subsequent seeks restore zero each. The selected tests passed, including the numeric oracles above. Nested batch calls have no separate reset count.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[prepareMotionReader](../../src/internal/staged-motion/prepareMotionReader.ts) binds one playback and [firstExistence](../../src/internal/frame-reading/firstExistence.ts). Both read and batch reach [readStagedMotion](../../src/internal/staged-motion/readStagedMotion.ts) and [playMoment](../../src/internal/staged-motion/playMoment.ts) directly. A declared start on an entering body can require one additional right read. It uses the same prepared playback. Only an internal held-frame preparation in [followFrames](../../src/internal/staged-motion/followFrames.ts) requests piece selection at startup and capture. General seeks never enter that branch.

[prepareStagedMotion](../../src/internal/staged-motion/prepareStagedMotion.ts) shares Geometry follower laws once per demanded rig identity. Pose arrays remain separate. Sections with identical order and placement references share the previous view. Scratch depth isolates reentrant calls. A nested batch owns its cursor. A rig is weighed only where a mass is asked for, once for all bodies that share it, and what it assumes is told at each of them. No global cache or solve participates.

Repeated reads are compared in `seconds in any order, twice, in one batch and from two readers give the same bits`, edits in `rate-only edits preserve both sides of a pause and leave earlier readers intact` and `a root stays at its solved arrival through the final hold, edit and reverse reads`, all in [AutoMovieKinematicsMotionPlaying.test.ts](../../src/services/AutoMovieKinematicsMotionPlaying.test.ts). [AutoMovieKinematicsMotionPlaying.limb.test.ts](../../src/services/AutoMovieKinematicsMotionPlaying.limb.test.ts) counts solver calls in `free returns and repeated offers keep each hold, with no solver calls in the reader` and sweeps in `four free pickup seeks use four sweeps and preserve the exact closure`. [prepareMotionReader.subnormal.test.ts](../../src/internal/staged-motion/prepareMotionReader.subnormal.test.ts) holds `the first knot of a subnormal clock survives a reverse batch and a fresh read`.

The compilation behind a reader is reused elsewhere. [repeatSolve](../../src/internal/span-recalling/repeatSolve.ts) checks its prefix, with `both sides of a seam belong to the solved prefix, later pieces do not` in [repeatSolve.test.ts](../../src/internal/span-recalling/repeatSolve.test.ts) and `independent wanted edit lends only solve candidates after a declaration tail changes` in [playLegs.test.ts](../../src/internal/staging-playing/playLegs.test.ts).

The selected batch, reverse, edit, bound rig, sweep, solver-call and subnormal clock cases passed. The selection also covered the declaration tail edit in `playLegs.test.ts`. No single case counts all preparations from the first seek through an edit and undo with ordered findings.

- satisfied: true

# src/services/AutoMovieKinematicsMotionPlaying.ts#AutoMovieKinematicsMotionPlaying.state

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[MotionPlaying.state](../../src/services/AutoMovieKinematicsMotionPlaying.ts) calls [readMotionState](../../src/internal/staged-motion/readMotionState.ts) for a continuation. It returns the nearest endpoint and a range finding for a second outside the motion. An inactive holder relation yields a damaged finding and the world sample. The rule depends on existence and custody, independent of the action and rig.

`a state hands on what the player gives, with the stored place in each holder and the lead of each relation` in [AutoMovieKinematicsMotionPlaying.test.ts](../../src/services/AutoMovieKinematicsMotionPlaying.test.ts) compares held local roots, loose state and relation shares to playback and demands both findings.

The held local roots, relation shares and both findings matched in the focused continuation case.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. [cutSections](../../src/internal/staged-motion/cutSections.ts) selects one order and its active holders. [groupCurves](../../src/internal/staged-motion/groupCurves.ts) takes one piece per selected curve and none from excluded placements. One selected moving root needs its place and attitude.
- Direct calculation: reviewed and applied. [readMotionState](../../src/internal/staged-motion/readMotionState.ts) copies local values from the evaluated slots, divides each quaternion component by its norm and reads each active lead through Geometry.
- Solving: reviewed and inapplicable. A cut has a prescribed state, including rates. No constraint or simulation step remains.
- Decomposition: reviewed and applied. [sampleBodies](../../src/internal/staged-motion/sampleBodies.ts) supplies world samples. Only the active relation list is renumbered. Unread intervals mark partial bodies on the requested side.
- Bounds: reviewed and applied. [momentWithin](../../src/internal/staged-motion/momentWithin.ts) clamps the second to the motion. Sorted disjoint placement lists admit binary search. Overlapping relations retain declaration order.
- Simplification: reviewed and applied. A held root reuses two played curves. Only a negative zero needs the lazy slot membership check to distinguish a constant shortcut from an evaluated cubic. A signed repeat rise can require a direct reread.
- Approximation: reviewed and inapplicable. The selected piece has the original coefficients. No inverse transform reconstructs a held position.

`state prepares only the queried phase without reading unrelated phase curves and preserves edit/restore parity` in [AutoMovieKinematicsMotionPlaying.test.ts](../../src/services/AutoMovieKinematicsMotionPlaying.test.ts) demands zero coefficient reads of the other phases in a motion of 16 phases.

The phase-selection case passed. In [readMotionState.test.ts](../../src/internal/staged-motion/readMotionState.test.ts), `a held root hands on the terminal value only on the outgoing side` checks the incoming [1, 2, 3] and outgoing [7, 8, 9] at the same cut. Both passed. An edit to the active holder itself remains unmeasured.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[readMotionState](../../src/internal/staged-motion/readMotionState.ts) owns one single-moment preparation. Its [playMoment](../../src/internal/staged-motion/playMoment.ts) evaluation returns body poses and leaves the held slots available for copying. The call retains no reader or global result. Edit and restore are part of the phase-selection case above, and `a root stays at its solved arrival through the final hold, edit and reverse reads` compares the state with a reader in the same [test file](../../src/services/AutoMovieKinematicsMotionPlaying.test.ts).

The selected edit, restore, signed-zero and repeat controls passed. Separate counts of detached links, follower preparations and solves during continuation remain unmeasured.

- satisfied: true

# src/services/AutoMovieKinematicsMotionPlaying.ts#AutoMovieKinematicsMotionPlaying.whole

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[MotionPlaying.whole](../../src/services/AutoMovieKinematicsMotionPlaying.ts) delegates to [wholeMotion](../../src/internal/staged-motion/wholeMotion.ts). Geometry expands omitted follower links. Existing body numbers, clocks, events and relation indices stay fixed.

`whole restores pruned follower links and plays them from leaders across scales and orientations` in [AutoMovieKinematicsMotionWritingDraft.test.ts](../../src/services/AutoMovieKinematicsMotionWritingDraft.test.ts) covers a cyclic hinge at scales 0.1 and 15. `whole skips prepareWholeRig on already-whole motions, deduplicates shared pruned rigs, and expands an unrelated multi-branch rig` covers a second layout at scales 0.05 and 20.

The expansion cases remain outside the focused reader selection.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. [isWhole](../../src/internal/staged-motion/isWhole.ts) compares link counts. A complete motion returns by identity with zero expansions. A required pruned rig has one expansion per distinct reference.
- Direct calculation: reviewed and applied. [wholeMotion](../../src/internal/staged-motion/wholeMotion.ts) copies the old indices and values, assigns minus one to new curve slots and takes rest values from the expanded rig.
- Solving: reviewed and inapplicable. Followers are determined by the rig laws. No additional pose, time or simulation unknown exists.
- Decomposition: reviewed and applied. Bodies share the expanded rig while retaining separate coordinate and rest buffers.
- Bounds: reviewed and applied. Only a rig with an omitted suffix needs extension. Its whole coordinate count bounds both destination arrays.
- Simplification: reviewed and applied. Three bodies with the same pruned rig require one Geometry preparation instead of three. Already complete bodies keep their references.
- Approximation: reviewed and inapplicable. Existing coordinates and curves are copied or referenced directly. Followers use the original laws.

The second case named above demands equal expansion counts for one body and for three bodies that share a rig.

Missing: counts for distinct rigs in one motion and for a mix of whole and pruned bodies. The cited case has not run on the present source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The expansion map in [wholeMotion](../../src/internal/staged-motion/wholeMotion.ts) lasts for one call. [prepareStagedMotion](../../src/internal/staged-motion/prepareStagedMotion.ts) binds the follower laws for the resulting motion only when requested links or mass need them. [playMoment](../../src/internal/staged-motion/playMoment.ts) evaluates body-specific values and rates with those laws.

Missing: zero preparations after the first read of an expanded motion, and a comparison of an expanded and a fresh reader with their findings after a changed rig and its undo. The two cases in [AutoMovieKinematicsMotionWritingDraft.test.ts](../../src/services/AutoMovieKinematicsMotionWritingDraft.test.ts) do not check either. That a read prepares nothing, and that a changed rig cannot meet an old expansion, follows from the source alone, because the map ends with its call.

- satisfied: true
