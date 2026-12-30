# src/services/AutoMovieKinematicsStepPlaying.ts#AutoMovieKinematicsStepPlaying.finish

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Truncates the movement layers (`stated`, `corrections`, `raised`, `pieces`, `led`, `taken`, `masses`) of a selected body set at `second` while leaving all other bodies untouched (`src/internal/leg-solving/finishMovement.ts`). Contains no motion-, action-, character-, or rig-specific branches. Delegates curve slicing to `cutPieces`; verified across `PERSON_LIFTS_STAGING`, `EXCAVATOR_DIGS_STAGING`, a custom scaled arm rig, and multi-body movement layers in `src/services/AutoMovieKinematicsStepPlaying.test.ts` (earlier results across 935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns `movement` unchanged by reference when `bodies.size === 0` or no entry changes, preserves entries of unselected bodies and entries ending at or before `second` by reference (`interval === one.interval ? one : ...`), shares `stated`/`corrections`/`raised` references when aliased to `pieces`, and drops entries starting at or after `second` (`AutoMovieKinematicsStepPlaying.test.ts` verifies `untouchedReads === 0` on untouched body coordinates, exact identity preservation, and restore parity, previously passed).
- Direct calculation: reviewed and applied. Exact interval clipping and polynomial cutting via `cutPieces` with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `finish`.
- Decomposition: reviewed and applied. Cuts each movement layer independently without re-running additions.
- Bounds: reviewed and not applicable. Exact cut at `second`.
- Simplification: reviewed and applied. `src/internal/leg-solving/finishMovement.ts` uses lazy copy-on-write `keep(entries, change)` in a plain loop (zero `flatMap` wrapper allocations) and reuses unchanged layer and piece references across all seven layers.
- Approximation: reviewed and not applicable. Exact bit-preserving curve truncation up to `second`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `cutPieces`, preserves untouched body entries and unchanged layers by object identity (`untouchedReads === 0`, lazy copy-on-write `keep`), uses no global caches or `WeakMap`, requires zero playback solves, and preserves exact restore parity (`AutoMovieKinematicsStepPlaying.test.ts` previously passed).

- satisfied: true

# src/services/AutoMovieKinematicsStepPlaying.ts#AutoMovieKinematicsStepPlaying.move

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Composes stated curves, additions (`layAdded`), joint corrections, loose runs, joint locks/ranges/swings, root carriers/holders, and surface rolling into `IMovement.pieces` and `slips` via `src/internal/leg-solving/playMovement.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates folding to `foldAll`, root carrying to `carryRoots`/`keepHolders`, loose overlays to `layRuns`/`layJoints`, and rolling to `layRolling`. Verified across `PERSON_LIFTS_STAGING`, `EXCAVATOR_DIGS_STAGING`, scaled custom rigs, `#8173` (`placeCarried.test.ts`), `#8100` (`scalePieces.ts`/`keepOpened.ts`), and `#8148` (`layAddition`/`AutoMovieKinematicsMotionAddition.test.ts`, previously fixed and tested in Kinematics, 935/935 files and 6,391/6,391 tests) plus `AutoMovieKinematicsStepPlaying.test.ts`.

The current holder correction in `src/internal/root-carrying/keepHolders.ts` distinguishes a free mass from a supported root using the resolved load. An earlier local check passed both Juggling cases. Five root files passed 36 selected tests. In earlier testing, 153 tests across eight files passed. This includes all cases in `AutoMovieKinematicsStepPlaying.test.ts`, `playMovement.test.ts` and `keepHolders.test.ts`. A world-space free flight, a supported handover and a bearer-relative path require different corrections.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Tracks per-body curve-identity dependencies via `layByBody` against `movement.made` so unchanged bodies keep their curves by reference (`reusedMoved.pieces[0] === coldMoved.pieces[0]` in `AutoMovieKinematicsStepPlaying.test.ts`, previously passed), uses copy-on-write maps (`ensureBeforeStops`, `ensureLedJoints`), and skips `moved`/`free` arrays when `movement.runs.length === 0` (`EMPTY_PIECES`).
- Direct calculation: reviewed and applied. Composes declared cubics, additions, and solved corrections algebraically with zero pose solving or physical simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `move`.
- Decomposition: reviewed and applied. Splits joint-only corrections (`inner`) from root corrections (`outer`), processes joints before held roots and surface rolling last, and invalidates only bodies whose inputs changed (`layByBody`).
- Bounds: reviewed and applied. Enforces joint range/lock/swing bounds (`keepLocks`, `keepRanges`, `keepSwings`, scaling `curve.terminal` cleanly in `scalePieces.ts` for `#8100`) and holder continuity (`keepHolders`).
- Simplification: reviewed and applied. Uses `EMPTY_PIECES`, copy-on-write maps (`beforeStops`, `ledJoints`), and call-local `nullCoordsByLength` reuse in `src/internal/leg-solving/playMovement.ts` so mixed place+coordinate corrections reuse one null-filled array per rig coordinate count instead of allocating via `one.coordinates.map(() => null)`.
- Approximation: reviewed and applied. Exact cubic composition where layers add; rolling and holder transforms respect staging tolerances; wave additions (`layAdded` -> `addLaws` -> `layAddition` -> `writeWave`) meet both value and rate bounds (earlier checks, 935/935 files, 6,391/6,391 tests).

In the earlier comparison, the second and fourth flights of a thrown body each had a 0.6 m release discrepancy. The old eased correction put the horizontal midpoint at -0.15 m instead of zero and reduced the arrival speed from 2 m/s to zero. A single world-space mass record with no support throughout the section now uses one line between the release offset and zero at the catch. Its second derivative is zero, so this correction preserves the supplied acceleration. Supported handovers retain their original curve. The two release durations in `keepHolders.test.ts` check position, horizontal rate and gravity at five instants each. A leading record covering only the first or last half, two bodies sharing a mass, a non-leading mass and a bearer-relative section all preserve the prior handover law.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Threads prior compiled per-body state explicitly through `movement.made` (keyed by input list identity `isSameList`) with copy-on-write maps and no global caches or `WeakMap`. `src/services/AutoMovieKinematicsStepPlaying.test.ts` (`ways projects declared spatial paths into world coordinates and skips non-spatial statements`) verifies exact piece reference reuse (`reusedMoved.pieces[0] === coldMoved.pieces[0]`), edit invalidation, and restore parity against fresh `move`.

`isSameSection` compares the flight flag before reusing a holder correction. The two duration controls in `src/internal/root-carrying/keepHolders.test.ts` compare changed, restored and fresh results with the same input pieces. For each duration the two partial intervals, a group and a non-leading record match a cold movement and undo to the original arc. Every carrier piece retains its identity through those changes. The 32 and 64 disjoint corrections in `playMovement.test.ts` share a single fold. This operation builds the movement before playback.

- satisfied: true

# src/services/AutoMovieKinematicsStepPlaying.ts#AutoMovieKinematicsStepPlaying.play

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/services/AutoMovieKinematicsStepPlaying.ts` passes the declaration, prior round, solve request and optional histories directly to `src/internal/leg-solving/playSteps.ts`. That pass lays the declared roots, orders dependent steps and delegates poses, obstacle routing, coupled mass motion and loose runs to their owners. The public `AutoMovieKinematicsStepPlaying.test.ts` exercises unrelated rigs and scales, verifies the played pieces and cuts only the selected body. The ownership and dependency choices use statements and rig data throughout. After the earlier long-advance timeout, a subsequent check recorded 945 of 945 Kinematics files and 6,471 of 6,471 tests passing, including `playSteps.test.ts`. Geometry and Physics failed in the same check. In earlier testing, all 80 tests in the public step and mass suites and `compileStagingMotion.work`, `continueStaging` and `openEdition` passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

In earlier testing, each coordinate could search unrelated prior targets, a turn read every body and a target repeatedly scanned all parts to find its dependencies. Two independent keyed axes already at their stated positions still entered the general pose program. Kinematics owns these calculations. The [public play entry](../../src/services/AutoMovieKinematicsStepPlaying.ts) is called by [playLeg](../../src/internal/staging-playing/playLeg.ts) and forwards the current leg and its histories to [playSteps](../../src/internal/leg-solving/playSteps.ts).

The [one-hinge comparison](../../../../.wiki/handover/7783/compiler-reform/motion-experiments.md#one-hinge-exposes-extra-pose-requests) recorded 5 and 9 pose search requests over 4 and 8 spans for a keyed wish, versus zero for a base. Both followed the same rest-to-rest cubic. Point goals also used zero searches but differed from that cubic by over 2° because the rates were open. A change to the declaration would discard that distinction.

The initial joint-only trial in [poseTarget](../../src/internal/target-solving/poseTarget.ts) requested planted relations, but a retry with the root open or an addition applied could request only the target. [continuingContact](../../src/internal/target-solving/solveSecond.ts) recognized a renewed pin only when its moving site was second in both relations. Both paths need the same support through the boundary. Historical failures reported for the walking and crowd cuts at 0.55 s, the stopping cut at 0.733934 s and the varied tap at touch0 require integrated replay. The observed knee excesses of 79,388.6 and 91,381.024 degrees per second squared and the touch miss of 8.859 mm do not identify the responsible pass on their own. Kinematics must preserve anchors and validate the resulting span against its original limits.

The root, reopened-chain and addition retries now share the initial list of needed support statements. A miss in that list can reopen the chain. The incoming contact lookup accepts either orientation of both frame pairs and still requires the same site and held moment. These changes leave the clock, tolerances and the delegated span checks intact.

A separate diagnostic gap affected frame relations whose lead keys never occur. Direct measurement could omit the lead. [settleJoint](../../src/internal/pose-solve/settleJoint.ts) now defers when [bindLead](../../src/internal/staged-motion/bindLead.ts) cannot resolve the curve. [prepareGround](../../src/internal/statement-measuring/prepareGround.ts) reports the missing lead. [solveMoment](../../src/internal/target-solving/solveMoment.ts) locates the finding in the original staging. [poseTarget](../../src/internal/target-solving/poseTarget.ts) forwards it and marks the usable target. Both the held-posture lookup and [repeatAnswer](../../src/internal/target-solving/repeatAnswer.ts) exclude reported answers from silent reuse. [fitRates](../../src/internal/target-solving/fitRates.ts) shares the position prefix across arrivals and a solve plan across the two sides and a bounded retry. A change of staging still invalidates the plan's active rows.

`src/services/AutoMovieKinematicsStepPlaying.test.ts#tell, untested, move, finish, and play execute cleanly across unrelated rigs and scales` requires a played result and at least one movement piece per body before checking cuts and report projection. It does not isolate a reversed renewal, a missing lead on a repeated posture or support during a root retry. Those cases and the measured cut failures remain open for the test and verification phases.

[solveMoment](../../src/internal/target-solving/solveMoment.ts) asks [settleJoint](../../src/internal/pose-solve/settleJoint.ts) before building a general question. For a fresh position with one ranked keyed statement, [askKeys](../../src/internal/statement-measuring/askKeys.ts) must supply exactly one unshared value per open axis on one body. Each value must equal the departure, lie inside the range by more than the limit margin and have positive departure cost and zero active comfort slope. The root is closed. Swing, ties, inferred final rates, competing statements, active boundaries, alternate starts, rate queries, reach bounds, mass rows and solid pairs keep their ordinary paths. The direct answer preserves the statement, [coordinate names, order and units](../../src/internal/statement-measuring/measureValues.ts). For k eligible axes together it emits k answers and makes zero general pose calls for that part. The tangent still comes from the authored rates. [The keyed controls](../../src/internal/joint-keeping/layKeys.test.ts) distinguish base lays, searches, range stops, competing ranks and acceleration findings.

- Demand: reviewed and applied. `src/internal/leg-solving/playSteps.ts` binds checks, clearances, surfaces, starts, order and poses to the leg. It prepares solids only when `needsSolids` holds. Demand includes the predecessors of selected stretches and loose runs. `neededSteps.ts` follows predecessors even if they begin beyond the cut. Retiming stops the pass before later steps use stale seconds. `settleKept.ts` returns before value ordering when no solved statement needs a later value.
- Direct calculation: reviewed and applied. `layBase` supplies declared curves. On failure `playSteps` reports its errors and uses `standBase`. `settleKept` reads a future free target from a completed earlier step or run when all its required bodies are available. A deciding writer normally requires a preview. When that writer itself awaits a completed movement, the dependent goal can defer too. An absent moment uses the statement start with an undecided finding. None of these choices depends on the name of the motion.
- Solving: reviewed and applied. Preview poses restrict `solveSecond` to the deciding statements and their free roots and coordinates, including ties. The pass keeps one successful knot per preview second. `leadTargets` poses the requested targets and `settleStep` reconciles the remaining joint, clearance and support demands. Only loose requests enter `playRuns` for responses that depend on physical interaction. A newly significant external load permits one replay from the affected step. `compareScores` selects the better movement by rank and chooses the replay on a tie.
- Decomposition: reviewed and applied. `orderRequests` orders coupled loose groups with their leaders. `orderKept` supplies the value dependencies. A reverse walk keeps only required previews and their prerequisites. `runAt` intersects each run with its member's lifetime and reads the incoming side at a cut. A run in the reader's own step is unavailable because runs follow the body's solve. The pose order separates independent parts at each knot.
- Bounds: reviewed and applied. `runRounds.ts` permits two counted repairs. A renewed choice of root leader does not consume a repair. A nonimproving score stops the search. `scoreMovement.ts` counts excesses above one tolerance per cell and gives unmeasured clearance infinite weight. `span-correcting/planSpans.ts` limits span growth through `SPAN_GROWTHS` and preserves required boundaries. A rejected split consumes its subdivision in `halveSpan.ts`. These limits bound work and cannot prove infeasibility.
- Simplification: reviewed and applied. Reuses `beside` (`ILooks`) and `besideClearances` across edits and `before` (`ILooked`) across retimes, `orderRequests.ts` reuses `laggingParts` from `groupLoose`, `findMassGroups.ts` (`#8191`) pre-indexes relations by endpoint body and monotonic `isLed` cursors, `layMassCourse.ts`/`leanMass.ts`/`solveLeanGains.ts` trim dense horizontal lift knots and use flat-`Float64Array` lean-gain solves (`67/67` passed + isolated `playSteps` long advance `19.709 s` in earlier testing), and `playSteps`/`span-correcting` batches (`160/160` + `101/101`) eliminate redundant span/contact work.
- Approximation: reviewed and applied in the delegated join. `span-correcting/solveSpan.ts` protects cuts, declared targets, retained readings, locks and mass boundaries before removing a generated contact excursion. For an adjacent reversal, both signed endpoint rates must be positive and their sum must be below three times the signed secant speed. These are the three positive quadratic Bernstein coefficients of the replacement cubic's derivative, which rule out a reversal on that coordinate. They do not bound the transformed tip or certify contact. `correctSpans.ts` recomposes the curves with `playMovement` and checks the movement again. If a later check loses a reading, it can retain the prior measured movement with its corrections, check and findings. Without a measured candidate the missing reading stays untested. A conservative bound for the edited walk and final contact, position and angle results remain unverified.

In an earlier replay, seed 307 matched the two-actor edit from an earlier audit. A generated contact pose at 0.8533042422128285 s stalled twice, after 17 and 19 rounds. `solveSpan` joined its 0° knee between 36.430612° and 57.662133°. Only 8.313 ms remained to the latter. The composed cubic reached 10,303.953989°/s and the contact missed by 39.718 mm. The reader reproduced the cubic. Two earlier checks also failed the edited walk. The fresh compile gave six errors and 39 warnings.

`solveSpan` leaves an unresolved generated pose out of the interpolation when a missed continuous hold folds farther away from both settled neighbours than their separation and the joint tolerance. The surrounding curve remains subject to the normal movement check. `halveSpan` charges the failed split and `planSpans` can restore its time as a required boundary. In `solveSpan.test.ts` a one-metre lever with stationary endpoints 60° from the failed pose reached 10,800°/s in the original join. Omitting the split kept its tip at the pin and its rate at zero on both sides, with zero extra pose requests on replay. The control preserves an authored time and a separate velocity break.

In earlier testing, 162 selected cases passed including that lever and two free targets travelling in opposite directions. Two existing `settleKept.test.ts` controls failed and 17 cases were outside the selection. The first version deferred a future frame even when a goal supplied its position. The revised rule keeps the preview when the value order identifies a writer and uses the completed movement of an independent free target otherwise. This revision, further checks on references to a rejected split, the edited walk and independent review remain unverified.

The added `playInLegs` controls compare the initiated approach before and at a 0.125 s cut with the same uninterrupted reach. They read both horizontal components of the moving target at 1 s and the stopped arm at 2 s. A separate pair in `playSteps.held.test.ts` asks two pivots to hold opposite 60° turns through release and reverse to 30° in the other direction. Both sets await verification.

The earlier target and handoff check passed 178 selected cases across 21 files with 19 outside the selection. Earlier, three of four original assertions failed. A grip opened the load without driving it. Two holders moved its brought position, and the flight inherited 0 instead of 1 m/s. `findTargets`, `fitRates`, `fitRelease` and `heldDepartures` keep the position through the transfer and solve the carrier for the incoming rate. The revised run passed 94 cases across eleven files. An earlier in-memory evaluation of the four original assertions with source overlays passed all four. The largest post-arrival offset was at most 1.15 × 10⁻¹⁶ m under either tested gravity.

`correctSpans` retains a previously measured movement with its matching check and corrections when refinement loses a reading. The new control in `correctSpans.test.ts` supplies three final states to the checker. A missing reading after a measured miss keeps that measured miss, a complete success replaces it, and an unmeasured request without an earlier candidate stays untested. Verification remains open.

`src/internal/leg-solving/settleKept.ts` now requests `rootSections` inside `isLoose` and retains the result for this preview pass. All preview solves use the same substituted staging, schedule, holders and ways. Each `rootGiver` still sees its own body and second. For k preview solves the direct section requests fall from k to zero when only joints move, or one when a root decision is needed. With a matching prepared plan the former calls were lookups. Without it each request traversed holders and ways. These are source counts for this caller alone.

`src/services/AutoMovieKinematicsStepPlaying.test.ts` exercises the public entry with two simplified rig stagings and a scaled keyed arm. It does not measure the preview work. `src/internal/leg-solving/settleKept.test.ts` covers a later writer, an absent moment, a cut and chains through both a free flight and a simulated flight. `src/internal/span-correcting/solveSpan.test.ts` covers the stalled knee and a reversal discovered on a later subdivision. `correctSpans.test.ts` distinguishes a missing first correction, a later lost reading, a met result and a request never measured. The current preview counts, curve bounds, edited replay and independent review still require proof. No checks ran for this change.

[leadTargets](../../src/internal/target-solving/leadTargets.ts) keeps one set of participants across the ranks of a step. [prepareTargetBodies](../../src/internal/target-solving/prepareTargetBodies.ts) indexes [declared components](../../src/internal/movement-plan/partStaging.ts) for the current staging and reads. The step also includes moving roots, mass participants and gap endpoints. Undeclared touches select the full staging. [poseTarget](../../src/internal/target-solving/poseTarget.ts) shares the departure reading across trials, while [nearTarget](../../src/internal/target-solving/nearTarget.ts) gives each trial its own coordinate vectors. [straightWays](../../src/internal/target-solving/straightWays.ts) reads the same participants. [readPose](../../src/internal/frame-moving/readPose.ts) follows holder links and [solveSecond](../../src/internal/target-solving/solveSecond.ts) adds missing live solid opponents. The complete read remains available to unrestricted callers. A step containing only one independent pair names two bodies for a departure even with N unrelated bodies. This counts requested bodies, excluding any additional holder links.

[preparePostures](../../src/internal/target-solving/preparePostures.ts) indexes earlier and appended knots by joint and statement. A requested joint and hold share a list built from the shorter history. Later knots extend that list. [repeatAnswer](../../src/internal/target-solving/repeatAnswer.ts) merges prior ranks and the current pass backwards from their first ineligible seconds. At a tie, held postures keep the first solve and repeated answers try the last. With K targets on K distinct joints there are K joint entries and no earlier candidates for those joints. Repeated targets on one joint can still inspect older matching parts. [turnGoals](../../src/internal/target-solving/turnGoals.ts) looks up the named second first. A miss reads the two [holder chains](../../src/internal/target-solving/missingTurns.ts) once for that goal. [solveSecond](../../src/internal/target-solving/solveSecond.ts) builds reverse edges once and visits each required part once, adding predecessors, followers and the body's mass writer. Original part order and renumbered predecessors go to [solveOnSupport](../../src/internal/target-solving/solveOnSupport.ts).

[prepareSolvePlan](../../src/internal/solve-order/prepareSolvePlan.ts) shares activity and keyed rows on the current clock. [settleKept](../../src/internal/leg-solving/settleKept.ts) makes zero requests for a body selection when every read can wait for completed movement. The first uncached preview read selects the bodies once from the original statements. The first preview solve builds one plan. Later solves share it and the lookup by solved second. [prepareTargetReader](../../src/internal/target-solving/prepareTargetReader.ts) keeps separate ordered geometry for carried and repeated poses. A changed body array, ordered pair, gap or selection rebuilds the reader. Places and cutoffs are supplied on each read. [recallPoses](../../src/internal/target-solving/recallPoses.ts) also compares [live relations](../../src/internal/statement-measuring/holdingRelations.ts) at the requested and kept seconds. A missing lead prevents component reuse even when its fallback number equals the earlier clean share. These are compilation paths. Their counts above come from source and do not measure playback.

Earlier selections included 27 passing cases in one group, including the two direct flights. In the other group both mirrored [free-flight chains](../../src/internal/leg-solving/settleKept.test.ts) missed by 0.1339745962155614 m at 0.5 s despite the order 2, 1, 0. Ten selected span cases passed. The direct flight alone cannot establish the result for a follower of a writer. [Loose grouping](../../src/internal/loose-running/groupLoose.ts), [held run edges](../../src/internal/solve-order/findBodyReadings.ts) and [preview deferral](../../src/internal/leg-solving/settleKept.ts) must agree on the run containing the named moment. The free case also depends on excluding empty solids when the other body is unbounded.

No checks ran under this implementation assignment. Missing proof includes both flight chains in both directions, [public play](../../src/services/AutoMovieKinematicsStepPlaying.test.ts), [edit and undo](../../src/internal/staging-playing/openEdition.test.ts), missing lead findings, the single- and multi-axis key paths, unrelated-body and history counts, fresh and reused ordered answers, the contact and walking replay, zero playback work and independent review of this revision.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The public step entry passes `before`, `beside` and `besideClearances` unchanged into `playSteps`. Its request-local checks, pose bindings and clearance histories serve the next edition. In `src/internal/staging-playing/openEdition.test.ts`, cold compilation measures positive pose work in each part. After a local edit and restoration the independent and standing parts perform zero pose work and the edited part performs less than half its original count. The insertion and reverse-order controls make zero new pose requests and reproduce fresh motion, warnings, errors and reports. An earlier check passed these controls.

[playSteps](../../src/internal/leg-solving/playSteps.ts) binds the [participant index](../../src/internal/target-solving/prepareTargetBodies.ts) to one play and [leadTargets](../../src/internal/target-solving/leadTargets.ts) includes the selected body numbers in the inputs to [repeatSolve](../../src/internal/span-recalling/repeatSolve.ts). A new body can change a previously complete answer into a partial one. [recallPoses](../../src/internal/target-solving/recallPoses.ts) binds relation readers by staging and clock. A lead that lost its last reached key can supply the same numeric share as before. Its missing finding requires a new solve. A reported or unsettled component is ineligible for reuse. The full solve remains available on a mismatch.

[Coincident and appended knots](../../src/internal/target-solving/arrivalIndex.test.ts), [held posture across an unrelated knot](../../src/internal/target-solving/poseTarget.test.ts), [answer reuse](../../src/internal/target-solving/repeatAnswer.test.ts), [whole turns](../../src/internal/target-solving/turnsOfTarget.test.ts), [changed components](../../src/internal/solve-order/prepareSolvePlan.test.ts) and [edit and undo](../../src/internal/staging-playing/openEdition.test.ts) need fresh results. The old run cannot certify the new input selection, missing-lead warnings, one preparation per path or zero rebuilds and solves from the first playback read. The assignment excluded checks and no independent review of these changes is recorded.

- satisfied: false

# src/services/AutoMovieKinematicsStepPlaying.ts#AutoMovieKinematicsStepPlaying.tell

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Executes a synchronous `work()` callback and optionally emits begin/end timing events to an explicitly injected `host.__automovieMotionProgress` listener without ever reading ambient `globalThis` hooks (`src/internal/leg-solving/tellWork.ts`). Contains no motion-, action-, character-, or rig-specific branches. `src/services/AutoMovieKinematicsStepPlaying.test.ts` verifies both injected listener emission (`events.length === 2`) and zero reads of `globalThis.__automovieMotionProgress` when `host` is omitted (`ambientReads === 0`). Earlier checks passed (935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Immediately returns `work()` with zero event allocation and zero `performance.now()` calls when `host.__automovieMotionProgress === undefined` (`ambientReads === 0` verified in `AutoMovieKinematicsStepPlaying.test.ts`, previously passed).
- Direct calculation: reviewed and applied. Direct function call wrapper with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run.
- Decomposition: reviewed and applied. Decouples progress telemetry from compilation logic via explicit host injection (`packages/kinematics/.agents/skills/mission/ownership.md`).
- Bounds: reviewed and not applicable. Exact pass-through wrapper.
- Simplification: reviewed and applied. Allocates zero objects on the default unlistened path; allocates two small event objects only when a listener is supplied.
- Approximation: reviewed and not applicable. Exact pass-through.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless injected-host wrapper reading no global state or `WeakMap` (verifying Kinematics L4 injection compliance), requiring zero preparation and zero playback solves (`AutoMovieKinematicsStepPlaying.test.ts`, previously passed).

- satisfied: true

# src/services/AutoMovieKinematicsStepPlaying.ts#AutoMovieKinematicsStepPlaying.untested

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Constructs a fallback `IAutoMovieStagingReport` marking every statement in `staging.statements` as `untested` with reason `"a report of this movement"` when report generation fails (`src/internal/leg-solving/untestedReport.ts`). Contains no motion-, action-, character-, or rig-specific branches. Exercised across `PERSON_LIFTS_STAGING`, `EXCAVATOR_DIGS_STAGING`, and a custom scaled arm rig in `src/services/AutoMovieKinematicsStepPlaying.test.ts` (earlier results across 935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Single linear pass over `staging.statements` invoked only on report failure fallback, setting `corrections`/`comfort` to `[]` only if requested in `staging.staging.report` and `null` otherwise (`AutoMovieKinematicsStepPlaying.test.ts:167-177`, verifies `asked`, `motion`, `statements`, `comfort`, and `corrections` across `[], ["comfort"], ["corrections"], ["comfort", "corrections"], []` on three unrelated stagings).
- Direct calculation: reviewed and applied. Direct object construction with zero curve evaluation, solving, or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run.
- Decomposition: reviewed and applied. Standalone fallback report builder reused by `reportPlayed`.
- Bounds: reviewed and not applicable. Exact metadata emission.
- Simplification: reviewed and applied. Linear O(statements) construction.
- Approximation: reviewed and not applicable. Exact fallback structure.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reused by `reportPlayed` with no global caches or `WeakMap`, requiring zero preparation and zero playback solves (`AutoMovieKinematicsStepPlaying.test.ts`, previously passed).

- satisfied: true

# src/services/AutoMovieKinematicsStepPlaying.ts#AutoMovieKinematicsStepPlaying.ways

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Evaluates where every declared spatial path leads its target frame in the world over `movement.pieces` (omitting coordinate-rate paths) so checking and reporting measure deviations against the same target trajectories (`src/internal/way-playing/wantedWays.ts` -> `followWays`). Contains no motion-, action-, character-, or rig-specific branches. Directly verified in `src/services/AutoMovieKinematicsStepPlaying.test.ts` across two unrelated rigs (`carrier` static-world path plus two-body `cart` + `slider` moving-frame path and skipped coordinate-rate path `type: "rate"`) and `src/internal/way-playing/followWays.test.ts` (previously passed `59/59` and `6,391/6,391`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Delegates directly to `followWays(timed, pieces, null)`, immediately returning `[]` when `timed.ways.length === 0` (`followWays.ts`, earlier checks, `59/59`), skipping non-path statements, and skipping coordinate-rate paths (`AutoMovieKinematicsStepPlaying.test.ts` asserts `movingProjected.map(({ statement }) => statement)` equals `[2, 3]` while skipping rate statement `4`, previously passed).
- Direct calculation: reviewed and applied. Evaluates laid path curves in their moving reference frames directly with zero pose solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `ways`.
- Decomposition: reviewed and applied. Reuses `followWays` (shared between internal checking and reporting) so both read identical wanted curves.
- Bounds: reviewed and applied. Inherits staging tolerance for moving-frame composition inside `followWays`.
- Simplification: reviewed and applied. Thin wrapper mapping `led.value` to `wanted`, with `followWays` empty fast path skipping `Map` and `prepareUnmoved` allocations.
- Approximation: reviewed and applied. Moving-frame path composition in `followWays` stays within staging tolerance (`followWays.test.ts` and `AutoMovieKinematicsStepPlaying.test.ts`, previously passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `followWays` directly with no global caches or `WeakMap`, is invoked only lazily once per report in `reportPlayed.ts`, requires zero playback solves, and matches repeated calls identically (`AutoMovieKinematicsStepPlaying.test.ts`, previously passed).

- satisfied: true
