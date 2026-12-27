# Compiler and engine optimization campaign

Start with the [handover and issue index](compiler-engine-handover.md) or [campaign #7747](https://github.com/samchon/automovie/issues/7747).

## Compiler and engine execution plan

Use [501d0b98157](https://github.com/samchon/automovie/commit/501d0b9815775f38b08a27e967859e2134701b3c) as the reference. Begin with the comparison protocol in 0. These are designs and testable predictions. They establish no speedup. Each item carries its own reproduction, source locations, proposed test titles, commands and stop conditions.

### Execution order

| Item | First decision | Dependency |
| --- | --- | --- |
| 0 | Can we distinguish a cold divergence, an invalid reuse and a harmless change in work? | None |
| S1 | Which answers can this edit invalidate? | 0 |
| S2 | Which movable coordinates actually have to be solved together? | S1 read tracking |
| S3 | Which fixed boundary conditions exclude every permissible trajectory? | 0, then S2 for local pruning |
| S4 | Which exact questions has the published motion already answered? | S1 edition and time keys |
| A5 | Which continuous bounds can be decided from the declared curves? | S4 exact questions |
| A6 | Which moving pairs can be excluded after the strict margin is correct? | 0 for Geometry, S4 for shared proofs |
| A7 | Which unchanged payloads can survive under existing ownership rules? | 0, S1 and S4 |
| A8 | Which repeated placements and deformations dominate delivery? | 0, plus A6 for physical candidates |

S marks the first four optimization priorities. A marks subsequent work. Start each independent part once its inputs exist. A5 and A6 feed only the extension of S4 to wider domains. They do not block identical-question reuse.

### From a declaration to a delivered answer

1. Bind each declaration by source path, enclosing repeat indices, stable sibling ID and role. Keep ordinal separately for ordered choices, arithmetic, events, draws and findings. Validate all alternatives structurally. Solve only selected demands. Retain required failures even when a value has no downstream reader.
2. Compiler records directed reads of choices, missing inputs and selected values. On a requested edit, re-evaluate affected selection scopes first. Traverse old and new reads to find candidates. Revalidate by current inputs. Replace edges even on an equal answer. Publish the complete current value and its findings together. Keep previous snapshots readable through failure and eviction.
3. Kinematics resolves shared clocks, then forms the movement plan for each clock. Use one-sided events and timed unknowns to partition coupled constraints. On retiming invalidate that clock's dependent partitions and proofs. At each correction follow changed boundary rates, holders, reactions and active constraints back through their consumers. If independence fails, reopen the coupled solve before publishing.
4. Derive checks from requested predicates and the final motion. Geometry owns numeric enclosures and its existing environment travel operation. Physics owns continuous clearance. Kinematics owns the meaning of motion checks and their histories. Compiler binds each answer to its edition. Use public package roots and immutable values across these boundaries.
5. Keep only the declaration addresses, order and potential reads common to these three relations. A single graph would use clock-dependent decisions to choose the clock, turn one-way reads into simultaneous unknowns and treat a reused pose as proof of an unmeasured predicate.

For a 100-second motion edited only over [98,100], begin with the edited target, both neighboring knot dependencies and the old and new support candidates. An unchanged independent track must cost no new solve. A shared rate can reopen an earlier piece. A load transfer can reopen a partner. A shared clock can affect the entire movement. Check a point at 98 from both sides before claiming a retained prefix. Report the touched interval and the first dependency that widened it.

### Eliminate work before storing it

Trace consumers backwards from final quantities, sound, events, state transitions and findings. Fold fixed dimensions and rig constants once. Hoist invariant transforms and the sparsity pattern out of repeated probes. Reuse numeric factors only on identical matrices. Share equal pure questions with their findings, then restore distinct occurrence addresses. Keep the declared base, evaluate exact curves and solve only residual unknowns. Compile lookup and evaluation for playback. Require zero solves, searches and integrations on prepared reads. Keep mandatory drawn and interaction checks.

Measure calls and distinct inputs before indexing. Include selection, comparison, misses, discarded attempts, memory and release. Request-local structures die with the request. Keep new cross-request edit indexes in the bounded Compiler session. Preserve the existing caller-owned, versioned shared store for eligible invariant answers. Run fresh controls with no shared store. Measure deliberate warm-store hits, eviction and closure separately. Stop superseded exclusive work at a safe point and discard late answers. Preserve shared work and committed effects. Use no JavaScript workers.

### Entry and completion

At the reference run the following from the repository root under the local test rules. Check active processes and hold the package and host slot locks for each Vitest run. Stop it within 45 seconds and release both locks. The first command includes the existing contradictory assertions. Use the separate counted command to inspect the baseline.

```powershell
pnpm --filter @automovie/test exec vitest run src/benchmarks/motion/internal/motionTrials.test.ts src/benchmarks/motion/internal/sessionTrace.test.ts -t 'only counted garment|timing omits the session|session accounting' --maxWorkers=1
node test/src/benchmarks/motion/run.cts --tree 501d0b98157 --workload sessions --input 'scene=limb,limb-return,squat,slides-held' --owner-counts
```

After a distinct candidate commit, run the counted comparison and the clean timing comparison separately. Use the same checked harness for both Git trees. Repeat against the immediate predecessor to attribute each change, then judge the complete batch against the reference.

```powershell
node test/src/benchmarks/motion/compare.cts --base 501d0b98157 --head HEAD --workload sessions --input 'scene=limb,limb-return,squat,slides-held' --owner-counts --session-differences
node test/src/benchmarks/motion/compare.cts --base 501d0b98157 --head HEAD --workload sessions --input 'scene=limb,limb-return,squat,slides-held'
```

Require deterministic reductions in actual work with a positive control. Keep original timeouts, tolerances, diagnostics and ordering. Preserve exact outputs for unchanged algebra. Establish a corrected reference by an independent oracle before measuring a bug fix. Separate setup, first read, warm read, edit, undo, eviction, restoration and full delivery. Report sample count, median, spread, worst delay, failures, missed deadlines and peak and retained memory. Mark changes within variation undecided. Repair regressions beyond variation before adoption.

Treat 2–3× faster cold compilation, 5–10× faster local edits, 3–5× faster repeated rig preparation and 5× faster large frames as investigative targets. For a target factor F, even eliminating an operation completely requires it to occupy at least 1−1/F of elapsed time. Profile the actual request before choosing a more complex method. Keep a correct net work reduction even if its time effect is unresolved. Record each outcome with the relevant commit, checks, work counts and matched comparison, or a documented negative decision for a conditional experiment.

## Research and disputed decisions

An undo can return an already resident version without a pose solve. That result gives no bound on the first edit. Reproduce both. An implementation difference on the cold request also invalidates a timing comparison. Locate the earliest difference before attributing a result to reuse.

The existing design already has an incremental database, prepared partitions, exact curve checks and instancing. The remaining question at each boundary is what the next consumer actually needs. Commit `30cc995076e` introduced edition reuse. `0c11ae34153` and `3381d8c3ca0` prepare independent movement groups on demand. `17958cf3c39` compares an answer before taking ownership. `e1081638b4b` traces session differences. Retain their controls and count additional savings. Earlier issues #7731, #7568, #7569, #7579 and #7718 covered demand, sampling, playback, public sessions and clearance oracles. The cases below target narrower decisions still exposed at the reference.

| Objection raised in joint design review | Decision and disproof case |
| --- | --- |
| A selected value alone can certify an unchanged group. | Reject. An inserted predecessor can change a choice. A cut on a different track can split the measurement. S1 compares all current slots and global cuts. |
| A fixed base makes a whole rig a constant. | Reject. A motor below it remains a producer. S2 switches a reaction on and off. |
| Fixed endpoints and a proof of infeasibility justify stopping correction. | Reject. A midpoint can reduce peak acceleration from six to four even against a limit of two. S3 preserves improvements. |
| Adjacent passing intervals establish the combined verdict. | Reject. A held position can slip across the join. S4 recomputes the aggregate and history. |
| Rounding roots and sorting reported contact times are sufficient. | Reject. A5 keeps two roots in a single time bracket. A6 orders entries before choosing a reportable witness. |
| Comparing the answer on its current record is sufficient for all edits. | Reject. A7 handles a new record separately and checks sharing in both directions. |
| A faster GPU kernel or a repeated population justifies a new backend. | Reject. A8 first isolates redundant writes on the existing path and measures full delivery. |

The integration owner designed 0 and the package boundaries. The dependency reviewer authored S1, S2, S4 and A7. The numerical reviewer authored S3, A5, A6 and A8. Both challenged the other group and resolved the selection, alias, retiming, contact and measurement objections above.

### Method references

Use [Rust's incremental query model](https://rustc-dev-guide.rust-lang.org/queries/incremental-compilation-in-detail.html) for ordered dependency validation and [Salsa's revision comparison](https://github.com/salsa-rs/salsa/blob/master/src/function/backdate.rs) for the difference between a fresh computation and a changed value. Preserve this repository's exact comparisons and durability rules. [Ruckig's second-order profiles](https://github.com/pantor/ruckig/blob/main/src/ruckig/position_second_step1.cpp) illustrate why endpoint velocities and acceleration branches matter. S3 derives its own necessary condition by integration. [Tight Inclusion's interval search](https://github.com/Continuous-Collision-Detection/Tight-Inclusion/blob/main/src/tight_inclusion/interval_root_finder.cpp) motivates keeping uncertain cells. Its primitive tests cannot decide the environment's strict margin or curved travel. Compare the [durability regression](https://github.com/salsa-rs/salsa/blob/master/tests/durability.rs), [trajectory tests](https://github.com/pantor/ruckig/blob/main/test/test_target.cpp) and [collision reference comparison](https://github.com/Continuous-Collision-Detection/Tight-Inclusion/blob/main/app/main.cpp) with local boundary conditions. No external implementation is imported.

## 0 · Establish cold, edit and undo equivalence before measuring compiler work

[Issue #7748](https://github.com/samchon/automovie/issues/7748)

Reference commit `501d0b98157`. Start here. Establish the comparison protocol before judging any other item.

### Reproduction and cause

At the baseline, run the existing test named `only counted garment fits and explicitly counted cast corrections mark their bundles` in the file below. It expects `markWorkload("sessions", [], false)` to return undefined. In the same directory `markWorkload.ts` uses undefined for an uninstrumented request and installs `markSessions` for an empty counter selection. `sessionTrace.test.ts` already expects counted sessions.

A saved pose count alone cannot establish equivalence. The first request can already differ between two implementations. A comparison across commits also cannot tell whether an edit reused the wrong result within one version.

### Work

1. Correct the stale negative assertion without dropping the garment, cast or uncounted controls. Follow `run.cts` into `internal/runInput.ts`. Undefined disables probes, `[]` enables default observations and named counts require a positive value on every row. Never request such a count for a valid warm zero. Fail on unknown names, omitted sites, duplicate substitutions and a second load of the same pristine file even when the original ten-file count still matches. Define the exact list of expected sites per harness version.
2. Extend `internal/sessions.ts` for limb inputs. Keep squat and slides-held as cold Kinematics controls. Today only the motion call is timed and `sampleSession` reads three instants on both sides. For each revision run A fresh, A repeated, B fresh, A to B, B to A and a fresh A again. Include an edit that changes only the origin of an equal value and a later edit of that origin. Run the same sequence after replacing the session. Capture each read immediately before a reused view can change. Force lazy fields in the same order. Keep independently obtained A and B controls outside the measured edit session. Every cold control uses a new compiler without a shared store. In a separate warm trial attach two sessions to one explicitly versioned invariant store. Check hit, zero capacity, version mismatch and closure. Never allow a declaration-dependent answer to enter it. Compare a failed edit and recovery as well as eviction and a restored archive. Keep the previous reader alive through undo.
3. In `stringifyObservation.ts` and `compareSessions.ts` check a lossless typed representation before any hash shortcut, including the closed reader. Tag all values unambiguously, including sparse holes, undefined, signed zeros, ordinary objects resembling tags, ordered maps and sets, typed views with offsets and buffer bytes. Reject unsupported values after projecting public readers to their observable reads. Compare the union of keys and full typed values before any diagnostic filtering of rate rows. Retain both versions of the witness. Compare within each revision first. Across revisions report the earliest differing observation by scene, request, phase, time, side, body, coordinate and value. Trace the supplied pose, executed pose and returned pose separately through Compiler `staging-compilation/registerPasses.ts` and Kinematics `target-solving/bindPoses.ts`. Add probes on the custom bound route and the local hit that bypasses Compiler. Separate calls, executions and reused results. Keep the original inputs and the original diagnostic order. Treat differing inputs, missing rows and incomparable revisions separately from a speed result.
4. Use traces for diagnosis only. Different amounts of internal work are allowed. Count invalidations, requirements visited, components solved, pose solves, exact checks, bytes copied and retained bytes at their existing owners. Keep call-site probes out of the timed bundle. Charge indexing, comparing, rebuilding, materializing, releasing and unsuccessful attempts to the request.

### Acceptance

Inject one changed signed zero, a reordered warning, a missing result and an equal pose carrying a changed dependency in separate small fixtures. The first three must identify the first difference. The fourth must follow the new source after a further edit. An unchanged warm read must execute zero pose solves. An instrumented and a clean run must return the same forced outputs.

Run the existing selector test with the new case. Use the reference comparison below on distinct revisions before interpreting time. For a harness-only change first run the same stored product through each harness separately. Never count a shorter trace as a faster product. Add separate closed-only, tag collision, sparse array and changed view byte controls. Compare every knot and both sides of every cut, shuffled seeks and all forced results after closure. Keep heap deltas distinct from high-water measurements. Record first-use time, edit time, undo time, warm time, dispersion, sample count and peak memory separately.

### Verification

Run the focused tests from the repository root. Add the new cases under the proposed filter names alongside the existing controls. Before each local Vitest command check live processes, take the shared run lock, use one run per package and at most four host-wide, stop within 45 seconds and release the lock on exit. Use the shared test type watch for a completed pass after the edits. Leave long runs and full suites to CI.

```powershell
pnpm --filter @automovie/test exec vitest run src/benchmarks/motion/internal/motionTrials.test.ts src/benchmarks/motion/internal/sessionTrace.test.ts -t 'only counted garment|timing omits the session|session accounting' --maxWorkers=1
node test/src/benchmarks/motion/run.cts --tree 501d0b98157 --workload sessions --input 'scene=limb,limb-return,squat,slides-held' --owner-counts
```

Use a distinct committed candidate and one fixed harness for both trees. Run the counted comparison separately from clean timing. Require fresh and edited equivalence before interpreting time. Report exact work counts, sample count, median, spread, worst delay, failures and peak and retained bytes. Keep original budgets, tolerances and ordered findings. Require bit identity for unchanged algebra. Verify intended corrections against an independent oracle.

```powershell
node test/src/benchmarks/motion/compare.cts --base 501d0b98157 --head HEAD --workload sessions --input 'scene=limb,limb-return,squat,slides-held' --owner-counts --session-differences
node test/src/benchmarks/motion/compare.cts --base 501d0b98157 --head HEAD --workload sessions --input 'scene=limb,limb-return,squat,slides-held'
```

## S1 · Limit movement invalidation to the time spans and inputs an edit can change

[Issue #7749](https://github.com/samchon/automovie/issues/7749)

Reference commit `501d0b98157`. After 0, implement the local requirement check first. Use S2 for any new partition and S4 before transferring proofs.

### Reproduction and cause

Adapt the two independent groups in `packages/kinematics/src/internal/movement-plan/partStaging.test.ts` to two non-rate frame paths on [0,1]. Prepare once with `Checking.prepare`. Run two consecutive checks on that preparation, passing the first answer as `last.checked`. Replace only one wanted place. Keep all other inputs, including the ordered pieces, fixed. Separately edit the final second of a ten-second walk through the public session. In `packages/kinematics/src/internal/least-work/prepareParts.ts`, equality of the entire wanted list decides whether any prior group can supply rows. A change in one group discards the other before the per-group piece check. Later savings in `keepAnswers` can conceal this work.

### Work

1. In `least-work/statementRequirements.ts`, identify target zero of each active non-rate path and every frame slot of each active addition. Include missing targets. Share the selector in `prepareWantedPlaces.ts` between checking and comparison. Index the first direct entry for each statement and target. On a miss for an addition, take the first same-frame entry in wanted order whose statement number is smaller. Save the source occurrence and slot before rewriting the result for the consumer. Resolve the current choices even for rows that can be kept. Compare both place and attitude by immutable identity for the first implementation. A changed frame, carrier, sided rate or unknown input requires the usual checks. Keep all other compatibility checks.
2. Match the immediate `last.checked.answers.requirements` by identity. For the new shortcut require identical ordered piece references throughout. Preserve the old changed-body shortcut only where global cuts also agree. `movementParts.ts` reads every piece boundary. After a completed look rotate inputs, pieces, selections and absences even on hits. Discard older history. Keep `beside`, loads, clearance, `growOpenSet` presence and `targetSeconds` bends on their own paths. Undefined bends and an empty list differ.
3. Have Compiler retain declaration occurrence, order and directed reads in the existing database. A dynamic outer query selects inputs for a keyed pure calculation. Keep the prohibition on dynamic reads inside a keyed calculation. Use `records/runRecord.ts`, `keepAnswer.ts` and `testRecord.ts`. Store origins in tracked reads outside any coalesced answer. Update dependencies even if the value compares equal. Use the union of old and new dependencies to find affected consumers. Verify recorded reads in their original order up to the first change. On success install the new ordered edges with `linkEdges` and refresh durability. The union is temporary and must never become the recorded read set. Keep the serial only for equal answers including findings. Preserve separate records for simultaneous versions and pin the old snapshot during the edit sequence.
4. Resolve coupled clocks before creating the timed movement plan. Split only at actual events, edits and affected knots. Preserve isolated points, the two sides of seams and the original inclusion rules. Follow old and new reads in both time directions through endpoint rates, timing, support, impact, balance and corrections. Mark each affected piece once per input revision. Recompute in dependency order on demand. Stop at identical emitted values, continuation state, events and ordered findings. Rebuild the affected component on an unresolved cycle or an unmappable occurrence.
5. Keep `packages/compiler/src/internal/staging-compilation/openEdition.ts` and `sameBodies.ts` conservative for whole-body reuse. Keep partial reuse inside Kinematics through `span-recalling/repeatSolve.ts` and `span-correcting/solveSpan.ts`. Retain their starting pose, rate, neighbor and correction checks. Never pass a partial body as a complete kept leg. Rebuild affected findings in declaration order.

### Acceptance

Adapt the existing changed-arm test. Count the rig and statement callbacks passed by `findRequirements` to `parts` separately from downstream answer reuse. Expect zero callbacks on the unaffected group and a positive count on the edited group. Compare all rows with a fresh solve. Delete a preferred place, insert an earlier alternative and change a previously absent input. Each must reselect. For consumer 3 reorder sources [2,0] to [0,2]. Change attitude alone. Split an unrelated piece at 0.4 in [0,1] with and without a wanted edit and undo. Require fresh parts on a changed cut. Switch equal sources A to B, edit A alone, B alone, only B warnings, then undo the switch and reverse the probes. Only the selected source may affect the result. Check material-derived versus explicit 0.7 in `openEdition.test.ts`. A throw must leave the earlier reader valid. Repeat with a changed cut, shared end velocity, a reversed edit and a global clearance request. Preserve earlier spans only when no path leads back to them. Retain `span-recalling/repeatSolve.test.ts` for a change at second three that reaches second one. An unknown dependency must take the complete affected solve.

Check duplicate direct entries and a missing slot becoming available. With equal curves, change only explicit bends from absent to an empty list on a path with a rate jump. Require fresh span selection even if the requirement row survives. On the unchanged clock with a changed target, require the exact affected callback set and zero callbacks elsewhere. Count slot lookups and piece comparisons too. For the walk compare both seam sides, rates, loads, events and ordered findings against fresh sessions after the edit and undo. A change confined to one independently prescribed piece must rebuild zero pieces on the other track.

### Verification

Run the focused tests from the repository root. Add the new cases under the proposed filter names alongside the existing controls. Before each local Vitest command check live processes, take the shared run lock, use one run per package and at most four host-wide, stop within 45 seconds and release the lock on exit. Use the shared test type watch for a completed pass after the edits. Leave long runs and full suites to CI.

```powershell
pnpm --filter @automovie/kinematics exec vitest run src/internal/movement-plan/partStaging.test.ts src/internal/span-recalling/repeatSolve.test.ts -t 'independent wanted edit|a changed arm prepares|forward reads propagate|both sides of a seam' --maxWorkers=1
pnpm --filter @automovie/compiler exec vitest run src/internal/staging-compilation/openEdition.test.ts src/internal/records/createDatabase.test.ts src/internal/records/register.test.ts -t 'writing the material friction|another source with an equal answer|dynamic durability switching|independent wanted edit' --maxWorkers=1
```

Use a distinct committed candidate and one fixed harness for both trees. Run the counted comparison separately from clean timing. Require fresh and edited equivalence before interpreting time. Report exact work counts, sample count, median, spread, worst delay, failures and peak and retained bytes. Keep original budgets, tolerances and ordered findings. Require bit identity for unchanged algebra. Verify intended corrections against an independent oracle.

```powershell
node test/src/benchmarks/motion/compare.cts --base 501d0b98157 --head HEAD --workload sessions --input 'scene=limb,limb-return,squat,slides-held' --owner-counts --session-differences
node test/src/benchmarks/motion/compare.cts --base 501d0b98157 --head HEAD --workload sessions --input 'scene=limb,limb-return,squat,slides-held'
```

## S2 · Separate simultaneous motion constraints from one-way reads and checks

[Issue #7750](https://github.com/samchon/automovie/issues/7750)

Reference commit `501d0b98157`. After 0 and the input tracking in S1. Return component membership to S1.

### Reproduction and cause

Use a motor-driven box joint under a fixed root, two arms reading its position and an unrelated moving rig. Give each arm a separate target offset. Edit the first offset, then the motor. Add a constraint allowing the first arm and box to exchange a reaction, apply a nonzero load and remove the constraint. Body membership alone cannot tell which unknowns must move together. See `packages/compiler/src/internal/staging-compilation/openLeg.test.ts` for the corresponding load and obstacle distinction.

### Work

1. Reuse the partition in `packages/kinematics/src/internal/solve-order/prepareOrder.ts` and `findParts.ts`. Identify variables by resolved body, coordinate, interval and side. Distinguish movable unknowns, fixed inputs, directional dependencies and predicates that only observe a result. Preserve passive coupling, shared unknowns and cycles.
2. Use `movement-plan/partStaging.ts` for conservative check groups. For a fixed clock, use `least-work/growOpenSet.ts` to expand correction freedom with the current holders, placed coordinates and wanted frames. A fixed root leaves distal joints movable. A shared fixed input creates no unknown. A shared free root, effort budget, support equilibrium or reciprocal reaction can join the components. Return a changed common time choice to the clock planner before rebuilding the partition.
3. Index joint and relation incidence once per preparation. Union overlapping writable sets and passive ties. Connect each producer to its readers, collapse strongly connected components, then process the resulting acyclic graph. Keep the existing `findParts` result where it already does this. Extend only when an observer shows extra work on an independent component. Snapshot mutable active rows, open coordinates, root flags and demand under `prepareSolvePlan`. Preserve warnings and retry failures. Match the resolved staging, reads and immutable demand. Copy active numbers, retained rows and open-coordinate arrays before callers can reuse their storage. Distinguish unrestricted freedom from an empty set. At `target-solving/solveMoment.ts`, account separately for carried bodies, direct scalar placement, repeated answers and full pose solves. Compare the actual narrowed inputs, including guesses, weights and neighbours, before skipping any solve.
4. Process independent components in stable declaration order. Expand from the permitted variables only when the original objective, priorities, tie breaks and choice among multiple valid answers are preserved. Reopen all affected components before committing any partial result if an assumed fixed input changes. Use the existing coupled solve for unclassified relations and unresolved global constraints.
5. Preserve references with no body, zero-duration events, repeated declarations and requests for all-body clearance. A spatial candidate adds a check. Only a relation able to change an unknown adds solve coupling. Rebuild the output rows by original occurrence.

### Acceptance

At a cold moment require two directed reads from the motor and no shared writable variable between the arms. After the first offset edit require work on that arm and zero new solves on the motor, second arm and unrelated rig. Choose a motor edit that changes both requested positions and require both followers to update. Under reaction require the box and first arm to respond together. The second arm stays downstream and is reconsidered only when its inputs or findings change. On removal visit each former dependent once for invalidation, then restore the directed split. Count changed components at the order consumer and require a strict decrease in redundant component evaluations against the baseline before expanding this path. Test a shared root, a closed chain and two equally valid poses with reversed input order. Compare each with the complete solver for position, velocity, force, impulse, objective choice and ordered diagnostics. Record active variables and matrix dimensions as well as solve counts.

### Verification

Run the focused tests from the repository root. Add the new cases under the proposed filter names alongside the existing controls. Before each local Vitest command check live processes, take the shared run lock, use one run per package and at most four host-wide, stop within 45 seconds and release the lock on exit. Use the shared test type watch for a completed pass after the edits. Leave long runs and full suites to CI.

```powershell
pnpm --filter @automovie/kinematics exec vitest run src/internal/solve-order/prepareSolvePlan.test.ts src/internal/solve-order/rigTies.test.ts -t 'one way motion dependency|the order is shared|a sum ties' --maxWorkers=1
pnpm --filter @automovie/compiler exec vitest run src/internal/staging-compilation/openLeg.test.ts -t 'one that things could meet|two that strike each other' --maxWorkers=1
```

Use a distinct committed candidate and one fixed harness for both trees. Run the counted comparison separately from clean timing. Require fresh and edited equivalence before interpreting time. Report exact work counts, sample count, median, spread, worst delay, failures and peak and retained bytes. Keep original budgets, tolerances and ordered findings. Require bit identity for unchanged algebra. Verify intended corrections against an independent oracle.

```powershell
node test/src/benchmarks/motion/compare.cts --base 501d0b98157 --head HEAD --workload sessions --input 'scene=limb,limb-return,squat,slides-held' --owner-counts --session-differences
node test/src/benchmarks/motion/compare.cts --base 501d0b98157 --head HEAD --workload sessions --input 'scene=limb,limb-return,squat,slides-held'
```

## S3 · Prove infeasible motion bounds before repeating a constrained solve

[Issue #7751](https://github.com/samchon/automovie/issues/7751)

Reference commit `501d0b98157`. After 0. Use the existing full solve first and S2 before pruning inside a component.

### Reproduction and cause

With exact endpoints and zero allowances take a slide fixed at zero and one metre, one second apart, with both endpoint rates fixed at zero. A speed bound of three metres per second permits the displacement. An acceleration bound of two metres per second squared permits at most half a metre. Repeating a correction that preserves all four boundary values and the clock cannot close the gap. The two weighted acceleration means in `least-work/certainExcess.ts` have magnitude two, so the present lower bound cannot exclude this case. Check the reach rules in `packages/kinematics/src/internal/span-correcting/prepareJointReach.ts` and the tolerances in `target-solving/proveTargets.test.ts`.

### Work

1. Start from `leg-solving/checkMovement.ts` and `retimeCorrections.ts`. Trace measured violations from `least-work/limitRequirements.ts` through `frame-adding/limitsBelowAdded.ts`. The no-addition branch skips its bound when `certain` is zero, so evaluate a separate certificate for an eligible acceleration miss before that return. Reuse the boundary selection in `certainBelowAdded.ts` and `certainBetweenPoses.ts`, including held prefixes and independent keys across layer splits. Verify each endpoint position and signed rate against its declaration. A fitted knot, a solved pose and a position pin alone cannot establish a fixed rate. Distinguish the played curve from the one below additions. Keep measured indices, coordinates and origins. Leave `certainExcess` available to `span-correcting/easeInteriorNear.ts` for improving splits. Use the right rate at the start and the left rate at the end (`left.pose`, `right.before ?? right.pose`). Require absolutely continuous velocity between them. Include acceleration-only limits. Enclose the largest allowed acceleration across the span after applying `rateAllowance` to each actual stretch and its overlapping phases. For duration h greater than zero, signed displacement d, signed endpoint velocities u and v and positive maximum absolute acceleration A, require both `abs(v-u) <= A*h` and `abs(d-h*(u+v)/2) <= (A*A*h*h-(v-u)*(v-u))/(4*A)`. The upper velocity envelope is the lesser of the forward and backward acceleration bounds. Integrating it and the corresponding lower envelope gives these necessary conditions. Handle zero acceleration as constant velocity and zero duration under the event contract.
2. For three fixed positions with continuous rate, adjacent secant rates may differ by at most `A*(h1+h2)/2`. Never apply this bound across an allowed jump in rate. Include all endpoint tolerances and admissible times with outward error bounds. Test every permitted winding on periodic coordinates or defer the decision. A failed guess proves nothing about the remaining choices.
3. Extend existing reach and support bounds only where every admissible solution is enclosed. Include slide travel, moving frames, contact normals, unilateral reactions and available friction. For one level support with no other horizontal input, compare required tangential force with the greatest permitted friction. Additional contacts, unknown loads and free rotations require a wider enclosure or a full solve.
4. Return a contradiction with units, interval, violated bound and both declaration origins only on strict separation. When allowed, send free times or paths back to their existing planner before retrying. Keep the public best pose and findings even on failure. Skip only work proved unable to change either. In `solveSpan` and `halveSpan` preserve the reopen, refinement and other coordinates. Suppress only a repeat of an identical failed candidate with unchanged inputs, objective and remaining options within this preparation. Never set a global unreachable flag. Keep the proof local to its clock. Use `schedule-setting/stretchPhases.ts` only when the endpoint rates scale with the clock. For fixed absolute rates test the admissible durations directly or defer to the complete planner. Do not turn a fixed-time contradiction into a minimum duration by uniform scaling.

### Acceptance

Check the example, its reverse, equality at A equal to four, permitted retiming to two seconds, zero acceleration, uncertain endpoint rates, a wrap through zero, a folded chain and a slide. Add an impact discontinuity and a second supporting contact that restores feasibility. For the fixed case keep the split that improves peak acceleration from six on `3t²−2t³` to four on `2t²` then `1−2(1−t)²`. Equality at four permits the latter. With fixed u=v=1, d=2 and A=1, h=1 fails but h=1.5 permits peak acceleration 8/9. Recheck durations directly since scaling fixed rates can overstate the time required. Compare the best played trajectory, measured residuals and ordered findings with a complete solve. Count attempts at the correction owner. One unchanged failed choice submitted twice must execute once when the second cannot improve the result or alter findings. A new midpoint, changed endpoint rate or changed clock must reopen the choice. Count deferrals separately. Require no rejection of a feasible control.

### Verification

Run the focused tests from the repository root. Add the new cases under the proposed filter names alongside the existing controls. Before each local Vitest command check live processes, take the shared run lock, use one run per package and at most four host-wide, stop within 45 seconds and release the lock on exit. Use the shared test type watch for a completed pass after the edits. Leave long runs and full suites to CI.

```powershell
pnpm --filter @automovie/kinematics exec vitest run src/internal/leg-solving/retimeCorrections.test.ts -t 'fixed endpoint acceleration|a timing bound needs a forced value' --maxWorkers=1
```

Use a distinct committed candidate and one fixed harness for both trees. Run the counted comparison separately from clean timing. Require fresh and edited equivalence before interpreting time. Report exact work counts, sample count, median, spread, worst delay, failures and peak and retained bytes. Keep original budgets, tolerances and ordered findings. Require bit identity for unchanged algebra. Verify intended corrections against an independent oracle.

```powershell
node test/src/benchmarks/motion/compare.cts --base 501d0b98157 --head HEAD --workload sessions --input 'scene=limb,limb-return,squat,slides-held' --owner-counts --session-differences
node test/src/benchmarks/motion/compare.cts --base 501d0b98157 --head HEAD --workload sessions --input 'scene=limb,limb-return,squat,slides-held'
```

## S4 · Reuse measured motion evidence only for predicates it covers

[Issue #7752](https://github.com/samchon/automovie/issues/7752)

Reference commit `501d0b98157`. After 0 and the edition and time keys in S1. Start with identical questions. Use A5 and A6 before widening temporal or clearance coverage.

### Reproduction and cause

At `packages/kinematics/src/internal/staging-reporting/prepareRanges.test.ts` a speed of 100.05 against a limit of 100 passes over the interval [0,1] and fails on the point [0,0]. Reusing the containing interval's pass would lose a finding. A cached pose also says nothing about whether every requested surface was inspected. The point test already protects this distinction. Look for repeated work by asking for a coordinate limit that reaches `askWithin`. Trace the same single coordinate, derivative order and full piece through `staging-reporting/coordinateLimits.ts` and `motion-measuring/sourceCoordinate.ts`. The first path can consume the checked extrema in `boundOrders`. The second calls `cubicRange` again in `sourceCubics.enclose`.

### Work

1. Carry the raw cubic evidence from `least-work/limitRequirements.ts` through `packages/compiler/src/internal/staging-compilation/reportPlayed.ts` to both report consumers. Start with one coordinate over an unchanged positive-length piece. Use the existing `prepareRanges` index only to find a candidate. Check the actual start, duration, order, unit and all four coefficients with `Object.is` after restarting and summing the played curve. Adding a coefficient to positive zero can erase its negative sign. Respect missing bodies and existence edges first. On a hit read only the raw extrema and their local witness times. Evaluate first and last with the current endpoint evaluator. On any mismatch call the original operation. Keep pre-correction and final motion distinct.
2. Follow `least-work/limitRequirements.ts` and `rateAllowance.ts`. Use the longest of the stretch and full strictly overlapping phases, with zero allowance for zero duration after that selection. A point at the junction of [0,1] and [1,10] differs from a point inside the latter. Match the body occurrence, coordinate or solid set, time domain, seam side, frame, units, bound, tolerance policy, phase and input dependencies for each requested predicate. Use exact matches first. Permit restriction only with a complete proof for the new domain and the same proposition. Recompute the decision under the new policy. A witness outside a subrange cannot prove failure there. Keep the subtraction in `sourceCubics.less` after differentiation and before finding extrema. A range shifted after evaluation can round differently. Keep `passes` tied to its own level and preserve the separate rounding allowances in `askWithin` and `cubicFaults`. Treat a sample, an interval proof and a witnessed failure separately.
3. Use the existing load replay guards in `leg-solving/replayLoads.ts`. Distinguish no measurement from zero, impulse from sustained force, and one solid from a full link. Retain open, failed and unsupported checks as distinct states. Cover overlapping requests by compatible segments only if there are no gaps in the required points or sides. For clearance match pair direction, containment, admission, required gap, slack, resolution, search mode and remaining budget. A first breach leaves the suffix unknown in `packages/physics/src/internal/clearance/proveOverTime.ts`. It cannot supply the deepest breach. A lower bound alone cannot supply exact distance or contact points.
4. Re-evaluate cross-segment predicates from their original inputs. In `least-work/searchFaults.ts` and `heldSlip.ts` two halves with normalized x positions −0.75 to 0 and 0 to +0.75 each fit a unit diameter but together span 1.5. Combine positions and recompute diameter and the first tied witness. Keep the history from `freeSince` for a turn count and `tieBegin` for a remembered coupling even on point questions. Missing history forces measurement.
5. On an edit invalidate proofs whose inputs changed even if the pose was retained. Feed valid evidence through the existing report path once. Keep original order and all distinct diagnostic occurrences. Do not cache a caller's formatted warning as the underlying proof.

### Acceptance

Force the question returned by `ask` through `spanMeasure` and `halveMeasure` to reach `enclose`. Compare the original four played coefficients before applying the requested derivative. Verify the interval and point in both query orders, one omitted solid, a point gap between intervals, a changed tolerance, a changed load on the same pose and a failed check outside a narrower request. Compare fresh and reused witnesses, errors, warnings and unchecked ranges. Remove an earlier full turn at fixed final pose and rate. Demand a new verdict. Keep the existing twelve-extrema control. Count raw range evaluations at the second consumer independently of bound subtraction, root isolation and endpoint reads. Require one fewer range evaluation per exact hit and zero repeated raw evaluations on fully covered pieces. Change one coefficient sign from positive zero to negative zero in the evidence, or alter one duration, and require the corresponding fallback. Compare the full report with an independent run without evidence, including first and last, witness order, errors and unchecked intervals. Require no stale finding after undo.

### Verification

Run the focused tests from the repository root. Add the new cases under the proposed filter names alongside the existing controls. Before each local Vitest command check live processes, take the shared run lock, use one run per package and at most four host-wide, stop within 45 seconds and release the lock on exit. Use the shared test type watch for a completed pass after the edits. Leave long runs and full suites to CI.

```powershell
pnpm --filter @automovie/kinematics exec vitest run src/internal/staging-reporting/prepareRanges.test.ts -t 'range evidence coverage|a shorter reading|two slides share' --maxWorkers=1
pnpm --filter @automovie/kinematics exec vitest run src/internal/least-work/readSupports.test.ts src/internal/clearance-measuring/prepareEarlier.test.ts -t 'support answers distinguish|a balance of another play|a clear solid cannot cover' --maxWorkers=1
```

Use a distinct committed candidate and one fixed harness for both trees. Run the counted comparison separately from clean timing. Require fresh and edited equivalence before interpreting time. Report exact work counts, sample count, median, spread, worst delay, failures and peak and retained bytes. Keep original budgets, tolerances and ordered findings. Require bit identity for unchanged algebra. Verify intended corrections against an independent oracle.

```powershell
node test/src/benchmarks/motion/compare.cts --base 501d0b98157 --head HEAD --workload sessions --input 'scene=limb,limb-return,squat,slides-held' --owner-counts --session-differences
node test/src/benchmarks/motion/compare.cts --base 501d0b98157 --head HEAD --workload sessions --input 'scene=limb,limb-return,squat,slides-held'
```

## A5 · Compile exact curve bounds and isolate unresolved intervals

[Issue #7753](https://github.com/samchon/automovie/issues/7753)

Reference commit `501d0b98157`. After 0 and the exact-question contract of S4. Keep analytical bounds independent of the solve in S3.

### Reproduction and cause

On the unit interval the curve `q(t)=4*t*(1-t)` has zero at both ends and a maximum of one at the midpoint. The level one is a double root with no sign change. The current test already covers this turn. Add an absolute start of 2^53 seconds, duration two seconds and local q(t)=(t−1)² at level 0.25. Its two crossings at local 0.5 and 1.5 fall between adjacent absolute binary64 times. No representable interior timestamp exists. Ask for q ≥ 0.25 through `motion-measuring/sourceCubics.ts`, `cutAtBounds.ts` and `halveMeasure.ts`. Adding the epoch to both roots maps them to the endpoints. The rounded midpoint can also read the left endpoint, while the real minimum is zero. This is a static prediction to verify. Start at `packages/kinematics/src/internal/least-work/cubicFaults.ts` and `cubicLevels.ts`. Geometry already owns polynomial root isolation under `packages/geometry/src/internal/exact-polynomials/solveUnitPolynomialRoots`.

### Work

1. Classify each declared piece after time resolution as constant, affine, polynomial, exactly repeating or unresolved. Retain the original time origin, duration, units, coordinate, side and input identity. Use the existing piece evaluator for values visible to a caller. Make a transformed coefficient representation private to the bound calculation.
2. Use `encloseUnitPolynomialRoots` through a Geometry public root operation, exposing the necessary result there if absent. Isolate distinct roots with Sturm counts, use exact dyadic signs for admission and round every enclosure operation outward. Preserve counts when a bracket holds several roots. Keep local brackets separate from representable sample times. For each requested derivative order find all stationary points and threshold roots within the clipped domain. Include both ends under the actual inclusion rules, derivative jumps and constant intervals. Scale derivatives back to physical time. Share isolation only for the same polynomial, derivative, level and domain. Audit `sourceCubics`, `sourceRows`, `pushCurve` and `followTable` before handing them ordered interior cuts. Keep existing rounding allowances in `cubicFaults`. Pass the root count and signs to `motion-measuring/cutAtBounds.ts` before converting to absolute seconds. A rounded cut at an endpoint cannot justify deleting an open interval. Accept a midpoint classification only after proving the sign throughout the interval and verifying the midpoint is interior. Keep constant equality distinct from an empty root set. Preserve the original order of equal extrema.
3. Reduce repeated periods only when the clock, phase, offsets, contacts and inputs repeat exactly. Preserve first and last partial periods and the first occurrence of tied events. A polynomial component does not make a world-space rotation or distance polynomial.
4. For an unclassified expression apply conservative enclosures and subdivide only unresolved intervals. Use Geometry for numerical bounds and Physics for moving clearance. Fall back to the original complete method on inconclusive bounds, budget exhaustion or nonfinite arithmetic. Report uncertainty if no method establishes the predicate.

### Acceptance

Test the double root, a constant at the threshold, two nearly coincident crossings, non-unit duration, a zero-length event, reversed time where supported, a periodic seam, a phase edit and a rotating link. Use analytic witnesses as the oracle for elementary curves. Check that changing an observation grid from 30 to 60 frames per second adds zero proof evaluations for an unchanged analytic interval. In the large-epoch example require two roots in one absolute bracket, the local minimum zero at offset one and no passing whole interval. Keep the local violation and bracket. Where the contract requires an absolute witness and none exists, mark that part undecided. Test the same curve at epoch zero with both witnesses representable. Require one isolation per distinct needed question within a preparation, another on a changed threshold and no extra isolation on replay. Count requested output samples, drawn checks and required balance probes separately. Preserve all original witnesses and tie order.

### Verification

Run the focused tests from the repository root. Add the new cases under the proposed filter names alongside the existing controls. Before each local Vitest command check live processes, take the shared run lock, use one run per package and at most four host-wide, stop within 45 seconds and release the lock on exit. Use the shared test type watch for a completed pass after the edits. Leave long runs and full suites to CI.

```powershell
pnpm --filter @automovie/kinematics exec vitest run src/internal/motion-measuring/sourceCoordinate.test.ts -t 'curve interval witnesses|a left rate at a rounded seam' --maxWorkers=1
pnpm --filter @automovie/geometry exec vitest run src/internal/exact-polynomials/solveUnitPolynomialRoots/encloseUnitPolynomialRoots.test.ts -t 'maps times through the epoch and duration|two crossings in one absolute bracket' --maxWorkers=1
pnpm --filter @automovie/kinematics exec vitest run src/internal/least-work/cubicLevels.test.ts -t 'a turn that only touches the level is listed' --maxWorkers=1
```

Use a distinct committed candidate and one fixed harness for both trees. Run the counted comparison separately from clean timing. Require fresh and edited equivalence before interpreting time. Report exact work counts, sample count, median, spread, worst delay, failures and peak and retained bytes. Keep original budgets, tolerances and ordered findings. Require bit identity for unchanged algebra. Verify intended corrections against an independent oracle.

```powershell
node test/src/benchmarks/motion/compare.cts --base 501d0b98157 --head HEAD --workload sessions --input 'scene=limb,limb-return,squat,slides-held' --owner-counts --session-differences
node test/src/benchmarks/motion/compare.cts --base 501d0b98157 --head HEAD --workload sessions --input 'scene=limb,limb-return,squat,slides-held'
```

## A6 · Preserve first contact at the margin before pruning swept pairs

[Issue #7754](https://github.com/samchon/automovie/issues/7754)

Reference commit `501d0b98157`. After 0, reproduce the Geometry defect independently. Use the S4 predicate contract before sharing Physics answers.

### Reproduction and cause

Use the existing helpers in the test below. Give a stationary sphere and a translating sphere radius 0.5 m each. Hold the first at the origin. Move the second linearly from (-0.0005, 1.00099999, 0) to (0.0005, 1.00099999, 0) in one second with no spin. Both endpoint gaps exceed the default 0.001 m margin. The midpoint gap is 0.00099999 m. There is no penetration.

In `packages/geometry/src/internal/solid-travel/firstTouch.ts` the test uses the strict margin while the step uses the full gap divided by a speed bound. At 0.001 m/s that first step reaches the end without testing the interior. This prediction comes from tracing the code. Verify it with the analytic fixture. See the margin contract in `packages/interface/src/compiler/IAutoMovieCompilerEnvironment.ts`.

### Work

1. Keep the existing Geometry environment operation in `environment-runtime/installEnvironment.ts`. For two linearly translating sphere centres isolate the strict negative domain of squared separation minus the squared sum of radii and margin, using exact dyadic input values before additions. The analytic entry for the example is (0.0005−sqrt(1.001²−1.00099999²))/0.001 in real arithmetic. It is an infimum. Test an offset sweep from −0.00025 to +0.00075 that also misses at the midpoint. Compute the sign from the original binary64 inputs by clearing positive time denominators before squaring. Keep a local offset rotating with its body on the general path unless the centre itself moves linearly. Call `firstTouch({body,others,margin:1/1024},tell)` directly because the test wrapper omits the margin. For exact tangency use y = 1 + 1/1024, and for its neighbours add or subtract 2^-52. Expect a miss at equality and above it, a hit below it.
2. On other pace cells bound both translations and angular speeds times reach upward. Let L be a certified lower bound on the proxy gap minus both spreads, rounded down. Include offset from the rotation axis in each reach. For a positive speed bound V advance by at most max(0,L−margin)/V, rounding the subtraction, division and time addition down. Clip at both travellers’ pace changes and the last requested stop. Certify a static interval separately. A rounded `readSurfaceGap` cutoff or lower estimate cannot establish a hit. Require a strict upper bound, refining uncertain surfaces. Search unresolved intervals earlier half first, with bounded refinement and a no-progress exit.
3. Order pairs by isolated entry bounds before rounding a witness. Refine overlaps and use declaration order only on proved ties. Require a certified clear prefix to entry and the earliest representable in-contact sample that also reports a strict gap. The margin grants no general delay. Preserve actual witness gap, position and normal. If an earlier event cannot be ruled out, time or gap cannot be represented, or a budget expires, issue an environment fault with pair and interval beside the best readable value. Never return an unqualified miss or later winner. Test initial overlap, stationary equality, bad stops, simultaneous hits and motion after the first traveller stops. Test an unresolved earlier pair beside a later readable hit through the public environment operation. Require `success: false`, the readable hit and the earlier pair’s error. Keep errors from invalid stops and solids in declaration order even for pairs later excluded.
4. Independently in Physics start at `src/internal/clearance/proveClearance.ts` and its time branch `proveOverTime.ts`. Retain axis, width, bend and travel tests, original ordinals, placement budget, first versus deepest breach, least value and undecided ranges. Add swept exclusions only for apart predicates with certified motion of both sides including rotation, deformation and error. Containment and exact distance need their own proofs. Keep the box branch intact. Invalidate both old and new neighborhoods on edits. `collectSurfaceFrontier.ts` serves stationary facets in `loose-simulation/pressFacets.ts`. Do not transplant its identity guard. Discard a frontier before any in-place tree refit. Treat measured callbacks and closed loops as separate predicates. Preserve the admission decision, reason, budget exhaustion and each original answer row. A pruning bound cannot substitute for a requested distance. When the published lower bound or witness would change, retain the original evaluation.
5. Use exact existing narrow checks in original order. Preserve ID, time, position, normal, tie order and invalid-input diagnostics. Keep static numerical primitives in Geometry and motion-specific traversal in Physics. Keep candidate membership separate from reaction coupling.

### Acceptance

First establish agreement with the analytic oracle on the regression. Record that correction separately from optimization parity. Against an exhaustive corrected traversal, require no missed pair on sparse, dense, grazing, rotating, simultaneous and edited fixtures. Count tree updates, visited nodes, candidate pairs and exact gap calls. Require a strict reduction of exact calls on the sparse fixture. Retain the direct path where indexing costs more.

Use the off-centre sweep to rule out endpoint-plus-midpoint sampling. Compare the corrected direct path and the indexed path on the same revision. Treat the sampled reference in `test/src/benchmarks/motion/internal/searchTouch.ts` as a smoke check only. It can miss short contacts and accepts equality for exact readings.

In `readClearanceEnd.ts`, keep the existing ball check. For an apart pair whose enclosing balls overlap, skip `readLinkDistance` only when the new bound proves the same negative query at its actual cutoff `gap + enough`. Preserve the fallback distance bound and normal. For example, two parallel boxes of half-extents (5,0.05,0.05) m at y=0 and 0.5 m move at most 0.1 m along x relative to each other. Their 0.4 m separating gap exceeds a 0.02 m request plus 0.1 m travel. Check the same boxes with an intervening rotation that destroys this separation. Count calls beyond the existing ball test. A far-apart ball-only case must add no unnecessary hierarchy work.

### Verification

Run the focused tests from the repository root. Add the new cases under the proposed filter names alongside the existing controls. Before each local Vitest command check live processes, take the shared run lock, use one run per package and at most four host-wide, stop within 45 seconds and release the lock on exit. Use the shared test type watch for a completed pass after the edits. Leave long runs and full suites to CI.

```powershell
pnpm --filter @automovie/geometry exec vitest run src/internal/solid-travel/firstTouch.test.ts -t 'interior margin crossing|what cannot be read is told|two bodies that move' --maxWorkers=1
pnpm --filter @automovie/physics exec vitest run src/internal/clearance/proveClearance.test.ts -t 'swept apart candidates|calls vary once per unique span' --maxWorkers=1
```

Use a distinct committed candidate and one fixed harness for both trees. Treat this comparison as a smoke test. Verify the new fixture independently. Report exact work counts, sample count, median, spread, worst delay, failures and peak and retained bytes. Keep original budgets, tolerances and ordered findings. Require bit identity for unchanged algebra. Verify intended corrections against an independent oracle.

```powershell
node test/src/benchmarks/motion/compare.cts --base 501d0b98157 --head HEAD --workload first-touch --input case=ball
```

## A7 · Share unchanged immutable answer data across edits with bounded ownership

[Issue #7755](https://github.com/samchon/automovie/issues/7755)

Reference commit `501d0b98157`. After 0 has measured ownership cost. Use S1 to test dependency changes and S4 to verify retained findings.

### Reproduction and cause

Make a plain query answer with two independent immutable branches, two views into one binary allocation and an ordered warning list. Keep an old reader. Change one small branch, then change only a warning and undo. At `packages/compiler/src/internal/records/acceptAnswer.ts` equality already preserves a complete nonopaque answer before ownership work. A changed outer answer reaches ownership again. Measure how many unchanged bytes are visited and copied before adding a new representation. Use a projected key containing the edited scalar and a stable unit identity. Enable `frozen: true` and use a fresh mutable plain list of numbers for the changed-version trial. Substitute its equal earlier frozen branch only after validating every own data element. Keep the fresh list out of the store. Repeat with the same frozen list as a control. Keep caller-owned binary views in a separate mutation case. Record comparisons, internal copies, exported copies and allocations separately.

### Work

1. Trace plain, frozen, binary and opaque paths through `acceptAnswer`, `keepValue` and `releaseAnswer`. Count existing retained objects and underlying buffers once per owner. Record view offset, extent and alias relations. Identify the first unnecessary copy using the two-branch case. Stop expansion on a path already sharing all eligible values. Start with the first measured duplicate immutable branch. Compare a candidate from the same path in the previous answer before detaching the fresh branch. Match the complete shape and values under `equalValues`, including holes, explicit undefined, signed zero and map order where maps occur. Restrict the first sharing path to owned frozen data records and arrays with immutable descendants. Reject accessors and uncertain alias relationships. The stored candidate must have no mutable descendants. The fresh mutable numeric list may supply values to compare but must never be retained. `comparePairs` allows several matches for one object. Track old-to-new and new-to-old node correspondence within this ownership walk or defer. Change a scalar while going from one shared child to two equal copies and back. A digest can select a candidate but cannot establish equality.
2. Exercise both dynamic revalidation of one record and a stable identity with a changed version. In `register.ts` the latter moves the old record aside and `createRecord.ts` initializes a null answer. `acceptAnswer` alone cannot see both. Use an eligible subtree from the previous value supplied to the producer or a temporary ownership candidate during `runRecord`. Never copy serial numbers or edges. With no identity override, `readInput` can use the version as identity. A missing or evicted previous value takes the full path.
3. Reuse only values that the current store owns immutably and can compare exactly. Rebuild the path to the changed leaf and its required metadata. Keep equality, revision stamps and dependency replacement independent. Retain the registered equality and ownership contracts for opaque answers. Never intern a writable borrowed view. Preserve `lendAnswer` copies of mutable exports and `charge` reference counts for part digests. Keep warning owners separate from `valueOwners` and opaque playback and load readers outside the plain optimization. Preserve the identity of repeated children across changed and unchanged paths. Do not merge two distinct fresh children merely because their contents agree. Validate the complete answer before replacing ownership. Retain all shared owners through replacement and release temporary references on rejection or a thrown computation.
4. Keep live readers valid after replacement, undo, eviction and disposal in the allowed order. Copy before any writer can alter retained storage. Release the final reference exactly once. Include failed or cancelled work in ownership accounting. Keep the existing store budget and bound all retained indexes by their request or session.
5. Pass immutable public values between packages. Leave solver closures, mutable maps and temporary arrays in their owning invocation. Add no process-global identity table. Charge equality walks, hash collisions, copying and collection to the measured operation.

### Acceptance

Exercise equal fresh values, identical content with a new source, a single changed leaf, a warning-only change, two overlapping views, caller mutation, failed publication and eviction with a live old reader. Compare `[v,v]` with `[v,w]` for distinct overlapping subviews. `measureValue.ts` can preserve a repeated object within one walk and normalize distinct subviews into separate allocations. Count the owned allocations after normalization. Keep a second session on a shared invariant answer. Evict the first session’s record and account separately for the caller-owned store’s bytes until it closes. Include mutable maps and binary leaves below frozen parents, a parent keeping a child value without warnings and two sessions. Preserve the resident alternating versions guard in `trim.test.ts`. Require no internal copy of an eligible unchanged payload, one charge per backing allocation and no leaked reference after the last reader retires. Verify the old reader's bytes and warnings before and after every operation. Measure the same one-leaf edit at N and 2N unchanged list elements. Require zero additional internal payload copies of the eligible branch and a strict reduction in copied bytes against a baseline that copies it. Change that branch to force new ownership. Count visits, allocation bytes, peak live bytes and bytes still held after undo, eviction and close. Separate store charges from allocations retained only by a live reader. The existing two-version test must still execute exactly 1,000 times through 1,000 versions and alternating undo. Preserve the simple path when sharing adds more work than it saves.

### Verification

Run the focused tests from the repository root. Add the new cases under the proposed filter names alongside the existing controls. Before each local Vitest command check live processes, take the shared run lock, use one run per package and at most four host-wide, stop within 45 seconds and release the lock on exit. Use the shared test type watch for a completed pass after the edits. Leave long runs and full suites to CI.

```powershell
pnpm --filter @automovie/compiler exec vitest run src/internal/records/acceptAnswer.test.ts src/internal/records/trim.test.ts -t 'partial immutable answer|an answer that equals|a thousand versions|a retained report keeps' --maxWorkers=1
pnpm --filter @automovie/compiler exec vitest run src/internal/records/hintAndFrozen.test.ts src/internal/records/round2Hardening.test.ts -t 'reuses frozen siblings|separating value owners|projected-key queries detach' --maxWorkers=1
pnpm --filter @automovie/compiler exec vitest run src/modelIncremental.test.ts -t 'reuses invariant model queries across sessions' --maxWorkers=1
```

Use a distinct committed candidate and one fixed harness for both trees. Run the counted comparison separately from clean timing. Require fresh and edited equivalence before interpreting time. Report exact work counts, sample count, median, spread, worst delay, failures and peak and retained bytes. Keep original budgets, tolerances and ordered findings. Require bit identity for unchanged algebra. Verify intended corrections against an independent oracle.

```powershell
node test/src/benchmarks/motion/compare.cts --base 501d0b98157 --head HEAD --workload sessions --input 'scene=limb,limb-return,squat,slides-held' --owner-counts --session-differences
node test/src/benchmarks/motion/compare.cts --base 501d0b98157 --head HEAD --workload sessions --input 'scene=limb,limb-return,squat,slides-held'
```

## A8 · Measure instancing and GPU deformation against the complete cost of a frame

[Issue #7756](https://github.com/samchon/automovie/issues/7756)

Reference commit `501d0b98157`. After 0 defines matched comparisons. Gate hardware work on measured frame cost. Physical candidate trials also require A6.

### Reproduction and cause

In `packages/render/src/internal/formation-instancing`, inspect `buildPopulation.ts` and `bakeFormationClip.ts`. Population draws already support repeated prototypes and exceptions. Repeating a model alone does not demonstrate that another GPU path will help. Compare one instance, many identical instances, a single edited slot and equally many distinct instances with the same camera and output settings. Determine whether draws, deformation, transfer or preparation dominate.

### Work

1. Start with the step-aside exception of slot 1 over [1,2] in `buildPopulation.motion.test.ts`. Add a nonidentity unit tilt at the destination. Draw at 1.5, consume the simulated upload and draw at 1.5 again with camera distance 30. `placeSlotExceptions.ts` compares tilt by reference. Trace `prepareFormationTiltBlend` to a fresh slerp result. If equal components cause a redundant write, compare an immutable snapshot componentwise with `Object.is`, preserving the full arrangement rewrite. Require identical matrix bits, no new range or version, then one 16-element update for that shared slot at 1.75. Exercise `onUploadCallback`, hidden pending ranges, rewind and tier changes. Repeat the same time with the same camera, then cross a detail boundary. Repeat before consumption and require the existing pending range to survive. Read the attribute version before simulating a transfer. The fixture’s `upload` helper treats an empty range list as a full upload when called. At 1.75 the linear slot offset changes from 2 m to 3 m. Verify the resulting matrix changes and the shared range begins at element 16. Count the shared attribute once across tiers.
2. Record visible prototypes, material and image identity, skeleton layout, clip sample, morph weights, instance overrides, culling bounds, level of detail and pass. Batch only compatible draws. Keep per-instance identity for picking, exceptions, shadows and inspection. Preserve order where transparency requires it.
3. Measure unchanged frame, changed transform, one changed joint palette, one changed morph and one changed material. Update only dirty slots and affected bounds. Preserve normals, handedness, camera-dependent selection and return to the original pose. Use the supported path when an optional accelerator is unavailable. Report a missing required device, allocation failure or context loss and release resources.
4. Profile skinning, morphs, particles and repeated distance candidates separately. Admit a GPU trial only for a dominant measured cost. Include preparation, packing, upload, queue delay, execution, synchronization, readback, disposal and peak device and host memory. Keep GPU timing separate from user-visible frame latency.
5. Keep physical work outside Render. In a separate Physics experiment under the swept-pair task, limit any distance trial to conservative candidate generation. The display tolerance in `src/internal/skeletal-pose/skinGpuRelativeError.ts` cannot authorize removal of a physical candidate. Without a proved enclosure, retain every CPU candidate. Decide physical results on CPU in declaration order. Use no JavaScript worker pool.

### Acceptance

Check one changed instance against an independent draw, including a mirrored transform, transparent exception, animated bounds and a missing device. After the initial upload require zero additional matrix writes for unchanged slots outside a full arrangement rewrite and no stale resources on repeated creation and disposal. Compare matched beauty, normal, outline, picking and shadow output under existing tolerances. Record hardware, resolution, instance count and memory. Measure total frame time against the existing supported path at the same output quality. Profile the fraction of the complete request that acceleration can remove. If a fivefold speedup is investigated, even zero cost for the accelerated work requires at least 80 percent of the original time to disappear. Include transfer and setup costs before claiming a gain. The CPU formations workload measures matrix work without actual transfers. Require a separate matched hardware capture to claim GPU savings. Decline the extra path if the gain is confined to kernel time, correctness changes or ordinary scenes regress.

### Verification

Run the focused tests from the repository root. Add the new cases under the proposed filter names alongside the existing controls. Before each local Vitest command check live processes, take the shared run lock, use one run per package and at most four host-wide, stop within 45 seconds and release the lock on exit. Use the shared test type watch for a completed pass after the edits. Leave long runs and full suites to CI.

```powershell
pnpm --filter @automovie/render exec vitest run src/internal/formation-instancing/buildPopulation.motion.test.ts -t 'shared population edit|bounds pending matrix ranges|uploads only a moved exception' --maxWorkers=1
```

Use a distinct committed candidate and one fixed harness for both trees. Treat this comparison as a smoke test. Verify the new fixture independently. Report exact work counts, sample count, median, spread, worst delay, failures and peak and retained bytes. Keep original budgets, tolerances and ordered findings. Require bit identity for unchanged algebra. Verify intended corrections against an independent oracle.

```powershell
node test/src/benchmarks/motion/compare.cts --base 501d0b98157 --head HEAD --workload formations --input count=12,100,300
```
