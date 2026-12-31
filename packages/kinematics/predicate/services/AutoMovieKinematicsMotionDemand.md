# src/services/AutoMovieKinematicsMotionDemand.ts#AutoMovieKinematicsMotionDemand.trace

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[MotionDemand.trace](../../src/services/AutoMovieKinematicsMotionDemand.ts) calls [traceMotionDemand](../../src/internal/least-work/traceMotionDemand.ts), which walks back from requested outputs, judged conditions, required goals, contact-sampling reports and branch choices to the coordinates, moments and statements that they need. It tests bodies for solids, masses, holders and fixed roots, and names no action or rig.

[AutoMovieKinematicsMotionDemand.test.ts](../../src/services/AutoMovieKinematicsMotionDemand.test.ts) uses a two-legged, a four-legged and an excavator rig. It covers holders in `a held body needs what holds it`, joints in `the joints on its way to the root and no other` and statements in `two wishes that share only each other fall together, unless one has to be judged`. [resolveDemand.test.ts](../../src/internal/staging-playing/resolveDemand.test.ts) covers the production caller in `a distance needs both participants, including an unseen obstacle's path` and `demand attributes work to a required goal on an unrequested body and omits it when optional (#8561)`.

A body that falls or swings by its own mechanics can meet a solid that no statement names. Without a declared clearance the trace left such a solid out. Its root then stood at the world origin while the requested body was simulated against it. The answer of this method still leaves the meeting out, because the seconds decide which bodies fall, and its description now says so. [playLeg](../../src/internal/staging-playing/playLeg.ts) lists those bodies with [selfMoving](../../src/internal/staging-playing/selfMoving.ts) after each clock. [solidLifetimes](../../src/internal/movement-plan/solidLifetimes.ts) joins closed body lifetimes transitively within the time tolerance. Only groups with a free or released member can introduce an extra encounter without declared clearance. Unknown clocks, loose matter, choice or cycle changes, riding and discovered touches keep the broad fallback.

Missing: a test that requests one falling body beside an unrequested solid, one that requests a body pushed by an unrequested falling one, and a comparison of both with full playback. Nothing has run since this change, and an independent review is still to come. Include a disconnected later group, a bridging lifetime, a shared cut, a re-timed release and an open end. Count visits and compare the retained report and unread coordinates with the coupled control.

[forceBodies](../../src/internal/least-work/forceBodies.ts) follows each resolved measure through listAtoms. [sourceLoad](../../src/internal/motion-measuring/sourceLoad.ts) asks for the unfixed sides of a relation. [sourcePower](../../src/internal/motion-measuring/sourcePower.ts) can ask for either side of each incident load. [measureEffort](../../src/internal/motion-measuring/measureEffort.ts) can reach [gatherForces](../../src/internal/motion-measuring/gatherForces.ts) through several contacts. A carrier traversal limited to movable roots could omit a reaction through a leading contact. Kinematics now follows these participants separately from carried bodies in traceMotionDemand.readLoads. A fixed support ends the traversal unless the measure names it directly. The first effort or power read indexes the [bodies named by derived relation frames](../../src/internal/motion-measuring/forceBodies.ts), including held or delayed frames that cannot anchor a force. Their relation still has to reach measurement to report the missing anchor.

The traversal reaches at least what the measures read. `gatherForces` goes from a body over every relation in force to each other body that is not fixed, and `readLoads` goes over all relations of a body at any second to the same bodies. Power reads the loads at its own body, so its traversal ends after one relation. Every relation of a reached body is read with it. An influence on a reached body is among the writers of its unknowns.

Missing cases: a joint on a chain of three bodies with reversed pose lead against full playback, with a second chain on the same fixed support, a nested power predicate, a named load, a conditional lock and a contact that the clock adds. They are verification that is still to come, beside the falling-body comparisons, the independent review and CI.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

A fitted sheet needs the carrier pose even when no statement relates the two. The body visit in [traceMotionDemand](../../src/internal/least-work/traceMotionDemand.ts) keeps both fitting moments and requests loose movement once for the lifetime, including the motion that survives release. [traceMotionDemand.test.ts](../../src/internal/least-work/traceMotionDemand.test.ts) is the control for demand on those moments.

- Demand: reviewed and applied. `outputs === null` returns everything at once. [requiredStatement](../../src/internal/least-work/requiredStatement.ts) retains conditions, environment changes, required goals, events and conditional locks. [decisionTies](../../src/internal/least-work/decisionTies.ts) reads the original coupling controls. With no outputs or decisions, the early return also requires no branch predicates, contact samples, required statements or setless meetings. An empty worklist skips the index of `reads.ties`.
- Direct calculation: reviewed and applied. Resolved reads, link ancestors and mass levers decide the closure. No pose is evaluated and no second is set.
- Solving: reviewed and inapplicable. The backward closure has no unknown value.
- Decomposition: reviewed and applied. Coordinates, statements and moments have separate worklists. A shared row of ties propagates only an interval that [addMomentSpan](../../src/internal/least-work/addMomentSpan.ts) enlarges.
- Bounds: reviewed and applied. [restedCoordinates](../../src/internal/least-work/restedCoordinates.ts) bounds how far the unread joints can move the centre of mass together. Without stated masses every joint stays.
- Simplification: reviewed and applied. Once the clock separates groups, [traceMotionDemand](../../src/internal/least-work/traceMotionDemand.ts) expands each reached group once. Before the clock or where the solver can alter the group, every solid remains a possible obstacle. No spatial separation is inferred from the initial pose.
- Approximation: reviewed and applied. Joints under a balance may be left out while they move the centre by less than a tenth of `tolerance.distance`.

`no output and no judgement leave the statement graph unread` in [AutoMovieKinematicsMotionDemand.test.ts](../../src/services/AutoMovieKinematicsMotionDemand.test.ts) demands zero visits, and `move the centre by less than was allowed in every drawn pose` checks the balance limit over 50 drawn poses for each rig and tolerance. `one demand crosses a shared tie once and reaches no independent or removed member` in [traceMotionDemand.test.ts](../../src/internal/least-work/traceMotionDemand.test.ts) counts the tie rows.

Missing: the cost of the second trace and of the wider demand at two scene sizes. The cited cases have not run on the present source.

For each demanded effort, readLoads expands a set once per reached body and scans the participants of each incident relation. The incidence rows share one participant set per relation. The additional index visits derived frame parts once per trace that asks for effort or power and keeps the corresponding relation numbers. A statement without a force measure and without a carried mass ends before the traversal. Relations on disjoint parts of the clock widen the set, because no second is known before scheduling. That reads more and never less.

Missing counts: the visits on sparse and dense chains at two sizes, with the new trace after retiming, and the work with and without each force measure. They are verification that is still to come, beside the independent review and CI.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The caller supplies the reads, so one reading serves the trace, the solving order and the report. The list of heavy joints is prepared once per body and call. No global cache exists and playback calls nothing here. [playLeg](../../src/internal/staging-playing/playLeg.ts) traces again after a clock change instead of keeping an answer whose falling bodies may have changed. It lays an omitted path after all when the new demand reads it, through [readsOmitted](../../src/internal/staging-playing/readsOmitted.ts).

The first case named under the counts also compares an edited and a restored request. `a demanded base keeps only independent edits after reading the new rigs and clock` in [keepDemandedBase.test.ts](../../src/internal/staging-playing/keepDemandedBase.test.ts) covers reuse behind a demand.

Missing: an edit of the clock that lets a body fall and its undo, compared with fresh compilation. The cited cases have not run on the present source.

The force traversal belongs to one trace. [playLeg](../../src/internal/staging-playing/playLeg.ts) revisits selection when the settled reading introduces contacts or riding supports. The answer depends on the reading and the outputs alone and is kept nowhere, so an edit or its undo gives what a fresh reading gives. No case changes just the intermediate contact or an external influence, undoes it and compares the reactions, the unread coordinates and the ordered findings with fresh play. That case, the independent review and CI are still to come.

- satisfied: true
