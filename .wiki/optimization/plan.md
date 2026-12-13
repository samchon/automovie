# Optimization plan for PR #5016

Read the [December 14 handover](handover.md) for the implementation after the first pass and outstanding checks. The schedule below records the original plan. Use [6e5eef9ea8](https://github.com/samchon/automovie/commit/6e5eef9ea8) as the source checkpoint. The [profile](../performance/motion-cost-plan.md) measured an earlier revision. Keep [the original plan](https://github.com/samchon/automovie/blob/6e5eef9ea8/.wiki/optimization/plan.md) for its experiment history. Compare the original handoff below with the [first implementation pass](#first-implementation-pass).

## Two-hour handoff

Start with the [complete profile and SDK failures](../ci/motion-profiles.md#complete-run-on-december-13-2026). Treat 10 and 100 ms as investigation thresholds for a single ordinary action. Record whole takes separately. The factors below test sensitivity. They do not predict a replacement algorithm. Even removing body fitting at zero cost leaves roughly 983 and 582 ms in the two local probes under proportional sampling. Attribute that remainder independently before projecting millisecond results.

| Minutes | Work | Evidence to retain |
| --- | --- | --- |
| 0–25 | Inspect all failures and successful hot paths. Trace arm spans, walk overlap, support poses and partner placement. Compare the [solver study](../oss/solver-speed.md) with actual callers. | Record inputs, event counts, fit calls, retries, allocations and exclusive costs outside fits. Separate setup, preparation, sampling and checks. |
| 25–85 | After research, change each confirmed cause with its consumers and regression tests in one batch. | Resolve shared contact time and frame once. Construct feasible event poses and curve coefficients. Keep coupled constraints where required. Reject impossible inputs explicitly. |
| 85–110 | Verify the entire batch together. Run focused local experiments and the shared type watch. Leave full suites to CI. | Compare identical inputs in alternating order. Record medians, tails, worst cases and refusals. Read forward, backward and at isolated times. Count preparation calls during playback. Check contacts, speed, joint limits, clearance and continuity. |
| 110–120 | Record evidence and remaining work. Follow the PR push rule and review current checks. | Report commit, run, cases, before and after by stage, unresolved failures and unverified claims. Never infer readiness from elapsed time. |

Use the times as planning targets. Finish each workflow phase across the scope before the next. If the time budget expires, preserve incomplete work and the exact next step. Keep all checks and tolerances intact.

## Decision

Resolve the contact goal first. Prepare the few event poses and curve coefficients that determine the action. Read the result at the requested time. This works directly when event timing, reference motion and the allowed path determine a feasible pose. Two endpoints alone leave the approach direction, elbow or knee branch, speed and clearance undetermined.

[Run 49112399601](https://github.com/samchon/automovie/actions/runs/49112399601) used head `b8e97626e7` and merge `de441078d0`. Of 396 completed takes, 387 spent more time preparing than sampling all frames. The [engine breakdown](../performance/engine-cost-plan.md) totals 1,664.16 s preparing and 73.26 s sampling. The [support probes](rebaseline.md) found repeated whole-body solves during preparation. They found no such solves in the sampled playback of two mat actions. These measurements justify attacking preparation first. They cannot establish a single cause for all slow takes or an unbounded recursion.

## Which of the 14 candidates still need work?

Of the [ten motion candidates](../performance/motion-cost-plan.md#decisions-for-the-ten-candidates) and [four related paths](../performance/engine-cost-candidates.md#where-a-table-can-still-cost-too-much), 12 need measurement or a change. A prepared target and event curve could replace the specified work in four and reduce part of the work in five. That gives nine opportunities among the 12. Three need another method. Two already implement the proposed change for the named case. No new speedup has been verified on matched builds.

Count each candidate once by the operation under consideration. Several can run inside the same fit or take. The counts describe engineering decisions. They give no fraction of execution time, issue coverage or expected pass rate.

| ID | Candidate | Decision | Boundary of the decision |
| --- | --- | --- | --- |
| 4 | Limb refits | Direct | Read the closed track when parent motion, target and bend branch are fixed and the displayed socket stays on target. Refit for independent overrides. |
| 9 | Tracked corrections | Direct | With absent perception throughout and zero carried correction, return the planned curve. Keep feedback when either input can change it. |
| 11 | Airborne rotation | Direct | Use a prescribed orientation arc for a held shape when timing and endpoint rates determine the turn. Retain required angular dynamics for changing inertia. |
| 12 | Relational pose | Direct | Follow a fixed local pose on a known rigid parent through a validated interval. A frozen point alone leaves the articulation free. The [API survey](../performance/engine-cost-plan.md#prepare-the-destination-before-the-path) found no stock production caller. |
| 1 | Support keys | Partial | Construct the base and planted limb at load changes. Simultaneous hand, foot and balance constraints can still require a fit. |
| 5 | Settlement | Partial | Give both subjects one event frame and time. Placement order, unresolved dependencies and changed anchors still require tracking. |
| 8 | Lowered reach | Partial | Use triangle bounds to reject impossible branches. A movable shoulder and floor clearance still affect the choice. |
| 13 | Retargeted contact correction | Partial | Solve an isolated two-link pin geometrically. A second pin can move the first chain's base. Recheck all pins after each affected key. |
| 14 | Quadruped pose | Partial | Prepare lift, plant and transfer by stride phase. Check terrain and shared body height across supporting limbs. |
| 2 | Recovery | Separate | After direct placement fails, reduce redundant derivatives and symmetric matrix work in the remaining coupled solve. |
| 7 | Collider scoring | Separate | Cull distant pairs with conservative bounds and retain the exact decision near contact. |
| 10 | Soft props | Separate | Order stateful load requests and compare snapshots with replay for rewinds. Interpolating the display cannot recover the missing state. |
| 3 | Obstacle geometry | Applied | Fixed shapes already bind readers in `95e101113a`. Count fallback misses and verify replacements before proposing more work. |
| 6 | Partner repair | Applied | The prescribed high five consumes one supplied meeting. Check the other participant and dynamic encounters separately. |

Start with support keys and count settlement requests around them. Profile recovery after removing redundant fits. The [checkpoint probes](../performance/motion-cost-candidates.md#partner-target-and-time-probes) also found 1,800 perception reads for 60 seconds with no corrections and zero new meeting requests on four high-five reads. Check how often those branches occur before pricing them.

### First implementation pass

For candidates 1, 5 and 6, check [which command receives the authored inputs](../oss/template-hints.md#automovie-action-inputs). A point without a meeting time can leave the approach calculation intact. For moving participants, distinguish the scheduled goal from [the first contact and response](../oss/template-hints.md#automovie-contact-resolution) before removing a search.

The following source review covers the working tree based on `e6b794cc72`. It records what each path now computes. The [matched probes](rebaseline.md#matched-local-probes-after-the-handoff) separate the checks from the code changes. Unmeasured paths have no speed claim.

| Candidate | Work moved or removed | Remaining work |
| --- | --- | --- |
| 1 | Reuse the last admitted support for the same authored shape and placement. | Recheck contact rows, heel directions and clearance. Both support actions still take seconds. |
| 2 | Carry accepted derivatives and exploit sparse products in the descent. | Coupled residual evaluation and recovery remain. |
| 3 | Bind the fixed forearm geometry when the limb solver has no external obstacles. | Check the changed obstacle and attachment paths separately. |
| 4 | Reuse an effector workspace across unmirrored seeded contacts. | Moving goals can still need a refit. |
| 5 | Reuse the admitted action during settlement when its dependencies agree. | A changed entry or partner can invalidate the first placement. |
| 6 | Compare feasible uniform dilation with the path-dependent timing solution. Preserve the prescribed meeting. | Dense checks still apply. Verify sparse repair separately. |
| 7 | Stop scoring a hull when its upper bound excludes contact. | Rest and grip regressions remain under review. |
| 8 | Reject an unreachable fixed wrist from the trunk before assembling planted legs. Share station observations across partner checks. | Keep the full checks for the feasible survivors. |
| 9 | Return zero for identical tracked and perceived inputs. Trim the constant prefix while keeping the interpolation boundary. | Feedback after divergence depends on actual state. |
| 10 | Read the two bearing sets without copying them and retain the original history for unchanged hand slots. | Real rewinds can still restart integration. |
| 11 | Compress the constant interior of a rotation hold while keeping the knots used by boundary derivatives. | Check the changing shape and transition stencils. |
| 12 | Bind a frozen target at the start of its active window. | A tracked target and active pose fits remain live. |
| 13 | Bind the pinned chains and their rest geometry before correcting the keys. | Check all coupled pins after correction. |
| 14 | Solve feasible hip turns geometrically and reuse the fixed foot triangle. | Joint branches, moving trunk and shared support height still constrain the pose. |

## How much time could this save?

At `6e5eef9ea8`, [one local profile per action](../performance/motion-cost-candidates.md#preparation-of-successful-supports) measured 14.962 s preparing a side plank and 8.428 s preparing two wide push-ups. Body fitting accounted for 7,692 of 8,233 and 3,521 of 3,782 CPU samples. If that work alone runs twice as fast, [the preparation model](../performance/motion-cost-plan.md#limits-on-possible-savings) gives 1.88× and 1.87× respectively. It assumes proportional samples and unchanged validation cost. Recovery is inside that work. Adding its savings again would overstate the gain.

For a separate estimate on the earlier CI revision, the [four mat-work takes](../performance/motion-cost-plan.md#evidence-and-priorities) took 187.78447 s preparing and 6.90011 s sampling. The [396 timed takes](../performance/engine-cost-plan.md#evidence-and-limits) include those four and total 1,737.42 s across both stages. Reduce only the four preparation times by the assumed share. Subtract the same saving once from each baseline and divide the original time by the remaining time.

| Assumed mat-work preparation reduction | Seconds saved | Four takes after change | All 396 after change | Overall time saved |
| --- | ---: | ---: | ---: | ---: |
| 25% | 46.95 | 147.74 s (1.32×) | 1,690.47 s (1.028×) | 2.70% |
| 50% | 93.89 | 100.79 s (1.93×) | 1,643.53 s (1.057×) | 5.40% |
| 75% | 140.84 | 53.85 s (3.62×) | 1,596.58 s (1.088×) | 8.11% |

These scenarios hold sampling and the other 392 takes fixed. The local profiles do not establish how much of mat-work can be removed. The totals sum work across shards and exclude packing, refusals, timeouts and missing rows. Predicting CI wall time or a gain on the full 1,037 entries requires a matched rerun.

## Prepare the action

1. Name the owner, time and frame of each required event. For a high kick, read the other actor's prepared head frame at impact, apply the intended contact offset and solve for the striking foot using its local contact point. Preserve any free rotation. When both participants determine the event, choose one shared frame and time, then place both against it. If either cannot reach it, solve those coupled constraints together or report the conflicting reach. Never make two live pose readers request one another to discover the event.
2. Check the entry and the goal before fitting the interior. Separate required contact, support area and normal from optional swing guides. Check reach, allowed angles, occupied hands, initial overlap and attainable duration. Record the failing point and direction in the same frame. A change of impact time invalidates the target read at the old time. A change to a prop or an upstream pose invalidates dependent goals.
3. Choose the intermediate events that change the path. A kick needs loading, lift, impact and recovery. A step needs release, clearance, first bearing and transfer. An event can change support or velocity without changing curvature. Compute two-link poses from the target and bend plane where the chain allows it, as in [ozz IKTwoBoneJob](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/ik_two_bone_job.cc). Preserve the preceding bend branch and test the posed body.
4. Prepare each span once. For endpoints at rest with zero acceleration use normalized time `u = (t - start) / duration` and displacement share `u³(10 - 15u + 6u²)`. For a moving impact or pass-through, prescribe compatible tangents. During a hold on a moving object, keep the local offset and follow its prepared frame. Reuse a world pose only for a stationary hold with unchanged inputs. Check extrema, spans between keys and both sides of every join.
5. Collect all failed intervals before editing. Repair the affected spans and any joins whose derivatives change together. Use the general solver for unresolved simultaneous constraints. Retain the validated fallback and exact admission checks. If the original input is impossible, preserve the supported prefix and report the cause. See [solver scope](solve-structure.md) and [stagnation limits](fail-fast.md).

## What a direct solution requires

For an impact at a known second T with a prescribed foot orientation R, let H(T) be the head transform, p the head-local contact point and q the point on the striking foot in ankle coordinates. The ankle goal is `H(T) · p − R · q`. Evaluate H(T) once per unchanged impact. The ankle can then be placed by two-link geometry if the hip, segment lengths and bend plane permit it. Recompute the reach bound if rotation or hip position is free.

A positive-duration interval with endpoint positions A and B and endpoint velocities V and W determines a cubic. Store `a = A`, `b = duration · V`, `c = 3(B − A) − 2b − duration · W` and `d = 2(A − B) + b + duration · W`. Evaluate `a + u(b + u(c + u · d))` for the requested normalized time. Treat zero-duration events as boundaries. This construction satisfies the specified endpoint values and rates. Check intermediate clearance and speed separately.

When impact time is unknown, the target moves in response to contact, or the path must clear obstacles, identify the remaining unknowns and solve only for them. Record objective evaluations and the reason each search ends. Preparing N distinct event poses still requires work proportional to at least N.

## Cost of a time query

A reader asked for second 3 can evaluate a prepared polynomial without sampling seconds 0, 1 or 2. For one fixed-degree channel in a known span this takes constant work. [Segment selection](../../packages/engine/src/internal/keyframes/keyframeSearch/prepareSegment.ts) checks nearby spans with a caller hint and uses binary search on a miss. Arbitrary seeks among K irregular keys can cost O(log K). Total work also scales with requested channels, active chains and dependent transforms. The [reader](../../packages/engine/src/internal/keyframes/motion-sampling/prepareReadMotion.ts) preserves exact authored keys.

For an actual history-dependent response, identify the state and its active interval. Compare direct evaluation where possible, integration from a saved state and a prepared track. Include build cost, memory, backward seeks and independent readers. [Soft-body sampling](../../packages/engine/src/internal/soft-body-solver/prepareSampleSoftBody.ts) is an example of a step-indexed API. Establish that a production path calls it before assigning film cost.

## Scope of one development round

| Order | Shared cause and implementation | Evidence required |
| --- | --- | --- |
| 1 | Bind target, event time and immutable inputs once per dependency set. Resolve repeated support keys and provisional versus final placement first. | Count unique goal sets, placement callbacks, repeated fits and invalidations in mat-work, side plank, push-ups, inchworm, paired touch and a moving target. |
| 2 | Fit a direct path through admitted events. Restrict repair to the violating span. Check that a released hand or foot starts the next action clear. | Compare full and partial plans, refusal reasons, actual poses at joins, support slip, contact normal, velocity and clearance. Include retiming, reversed seeks, changed partners and cuts. |
| 3 | Profile residual solver cost. Compare recovery probes, active columns, trust retries and factorization reuse only where time remains material. | Match the cold reference on feasible, infeasible and near-limit input. Show retained accuracy and reduced total preparation time. |
| 4 | Measure engine, render, host and delivery costs on the same workload. Keep independent fields in the [remaining work inventory](remaining.md). | Separate setup, binding, sample, drawing, transfer, packaging and test overhead. Report whole-take change and memory alongside local gains. |

Complete the investigation across owners first. Group changes by cause with their consumers, then verify the integrated batch under the [workflow](../../.agents/skills/development/workflow.md). Repeat the [measurement protocol](remaining.md#measurement-order) on matched revisions. Preserve all original assertions and include fast refusals, slow successes, timeouts and missing cases. One batch is a development strategy. Completion depends on the resulting evidence.
