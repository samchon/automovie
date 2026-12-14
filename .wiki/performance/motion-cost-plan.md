# Motion optimization for PR #5016

## Decision at 6e5eef9ea8

Derive an event's goal, time, required orientation and velocity before fitting the approach. Use a direct expression when the inputs determine one. Add a via point only to shape the visible path or resolve an obstacle. A via point is a constraint on the path. A mathematical inflection is a change in signed curvature and need not be a key.

The [current measurements](motion-cost-candidates.md#findings-at-6e5eef9ea8) support this priority with limits. A known meeting was consumed once. A moving target was read directly at a delayed time. An unresolved dependency could request placement repeatedly. Two slow single-person actions spent over 93% of profile samples in fitting already specified body targets. No measurement establishes recursive partner evaluation as the dominant cost across the inventory.

### What to compute first

1. Build the event schedule in dependency order, including the allowed timing alternatives. For a known trajectory, evaluate only the required site at its event time. For two unplanned roles with a specified common event, share one contact frame. A fixed destination alone does not determine when the participants meet, what orientation they need, or how to avoid an intervening obstacle.
2. For a free point transfer over duration D, use normalized time u = (t − start) / D. With stationary endpoints and zero endpoint acceleration, try p(t) = p₀ + (p₁ − p₀)(10u³ − 15u⁴ + 6u⁵) on the interval. A zero-duration event needs an explicit boundary rule. The straight transfer has peak speed 1.875 times distance divided by D. Use that value to test this specific curve against the available time. It is not a lower bound for every feasible path. A moving attachment needs the support velocity, and a through-contact action may require a nonzero arrival speed. Preserve its declared derivatives with Hermite segments.
3. Place the root and solve ordinary limbs from measured links and pole direction at the required keys. Use existing closed support seeds where admissible. Reserve a combined solve for conflicting branches, coupled limits or simultaneous supports that the direct solution cannot satisfy. Keep explicit contact constraints through every fallback. Never replace the caller's specified outcome to make the path cheaper.
4. Compile the accepted coefficients and any sparse event data once. Address uniform spans arithmetically and use the existing interval search on irregular clocks. Sample the selected formula and required chains directly. Test the motion at a late time before the first frame. State-dependent cloth and feedback still require a prepared history or equivalent model when their response matters.

### What the hand pose determines

A specified hand transform and a fixed local contact transform determine the wrist transform by composition with the inverse contact transform. They leave a choice of shoulder position, elbow direction and twist allocation unless other inputs fix them. Prefer the authored support frame and torso, then a declared elbow pole or the entry bend direction. A shoulder displacement needs an allowed body motion. If the target is beyond the outer sphere and translation along the reach is allowed, the distance beyond that sphere is the least axial displacement in the unconstrained two-link model. Validate that displacement against the other contacts and the actual rig.

For shoulder S, wrist W, link lengths a and b and nonzero d = ‖W − S‖, let e = (W − S)/d. For a reachable ideal chain, the elbow is S + xe + hp, where x = (a² − b² + d²)/(2d), h = √(a² − x²) and p is a unit pole direction perpendicular to e. Project the chosen pole into that plane. Handle a parallel pole, coincident endpoints and a straight arm explicitly, preserving the prepared branch through singularities. Use the [rig-aware placement](../../packages/engine/src/internal/motion-chain/prepareTwoBonePlacement.ts) for actual hinge and rest axes. Preserve the hand attitude by solving the residual wrist rotation and checking joint limits.

At 22:36:47 KST the [engine triangle solver](../../packages/engine/src/internal/two-bone-reach/prepareSolveTwoBoneIK.ts) on Node 24.18.0 with a = b = 0.30 m and d = 0.48 m gave lift 36.87°. Opposite poles put the elbow at (0.24, ±0.18, 0) m with each link 0.30 m. The ideal wrist can compensate for either orientation. This shows geometric ambiguity before applying anatomical limits. At 0.60 m the lift was zero. At 0.61 m the solver returned clamped. For a mandatory contact, change an allowed base or report the shortfall. Only a declared aim may stop short under its contract.

### Decisions for the ten candidates

| Inventory number | Evidence at this checkpoint | Decision for a single development pass |
| --- | --- | --- |
| 1. Support keys | Direct seed checks already exist. [Keyed support](../../packages/motions/src/internal/locomotion/prepareHumanKeyedSupport.ts#L300) now reuses a matching fixed posture after reading diagnostics. [Support steps](../../packages/motions/src/internal/support-contacts/prepareSupportStep.ts#L267) rotate a measured hindfoot around the lifted toe. | Prioritize the separate mat support path. Measure which keys, contact sets and swing guides still require each retry. Derive the rigid support and body branch first. Do not add another general cache. |
| 2. Recovery | Gram self time reached 29.70% of the side plank and 17.05% of push-ups. Recovery may restart from the original seed. | First avoid unnecessary recoveries. For remaining ones compare feasible seeds and the [engine plan](engine-cost-plan.md) for independent locked axes and triangular matrix construction. |
| 3. Obstacle geometry | The earlier call counts predate the obstacle bindings in `95e101113a`. | Verify fixed-shape fallback misses at this revision before attributing a current replay cost. Preserve transformed and replaced shapes. |
| 4. Limb refits | Fixed rig inputs are supported. The current [held grip](../../packages/motions/src/internal/held-prop/hand-to-face/prepareAimedFaceGrip.ts) preserves two material points and [touch](../../packages/motions/src/internal/touch-placement/prepareTouchGoal.ts) forwards limits. | Compare the prepared endpoint against the displayed socket after the parent moves. Keep the live solve only where independent inputs change the result. |
| 5. Settlement | A controlled unresolved cycle requested the same action twice. Once placed, three requests required only one demand. No actual scene multiplier was measured. | Count requests per event, dependency depth and unchanged preparation callbacks. Compile the shared event where both sides depend on each other. |
| 6. Partner repair | [High five](../../packages/motions/src/internal/partner-contact/prepareHumanHighFive.ts) already uses the shared meeting and freezes the target. Dynamic repair costs come from older terminal samples. | Reuse this event model for prescribed encounters. Trace positions, orientation, velocity and window overlap before any new repair strategy. |
| 7. Collider scoring | A prior terminal profile identified scoring. No current profile isolates it. | First reduce evaluated pairs with conservative bounds. Require identical final decisions for borderline contacts. |
| 8. Lowered reach | Length, wrist rotation and branch failure are distinct in CI. They do not prove that every fallback ran. | Check fixed-frame geometry before generating tracks. Preserve valid alternatives on a movable base. |
| 9. Tracked corrections | No-perception setup still walks the 30 Hz grid despite zero changes. | Eliminate that path only for a fixed absent perception and zero initial correction. Verify the branch occurs in a real workload. Keep genuine feedback within its window. |
| 10. Soft props | Forward engine continuation and motion boundary history are distinct. The latter can restart during preparation. | Attribute actual restart counts and load consumers first. Keep direct interpolation at display time. |

The role names below identify the original ownership areas. This research does not activate implementation workers.

## Evidence and priorities

The [completed profile run](https://github.com/samchon/automovie/actions/runs/49112399601) failed at head `b8e97626e7` on [merge de441078d0](https://github.com/samchon/automovie/commit/de441078d0b083780889e5efe821819a371f381c). On 2026-12-13 KST the [combined artifact](https://github.com/samchon/automovie/actions/runs/49112399601/artifacts/16676281200) replaced the partial snapshots. All 16 files agree on revision and total. They contain 1,037 distinct IDs and positions 0 through 1,036. The [report](../../website/build/profileReport.mts) requires every row to be measured. A failed check can still supply useful timings.

| Verdict | Scenes | Trials | Other | Cumulative elapsed s | Preparation s | Sampling s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Measured | 241 | 116 | 0 | 936.01 | 875.95 | 57.57 |
| Slow | 30 | 9 | 0 | 804.23 | 788.20 | 15.69 |
| Refused | 372 | 24 | 0 | 6816.54 | unavailable | unavailable |
| Timeout | 21 | 0 | 0 | 2520.02 | unavailable | unavailable |
| Missing | 6 | 0 | 218 | no run | unavailable | unavailable |

Elapsed sums rank workload across parallel shards. They do not estimate CI wall time. Of 584 distinct motion labels, 366 appear on executable rows and 237 on completed rows. Presence on a shared take cannot establish how much time a motion used. Count each take once.

Across 396 completed rows and 89,846 frames, preparation exceeded sampling in 387. The other nine are short entity scenes with 0.22 s combined sampling. Preparation alone exceeded film duration in 38 of 39 slow rows. In sorting-recycling take 2 the two phases combined exceeded duration by 5.83 ms. The largest average sampling cost was 7.38 ms per frame for bearCrawl. Averages do not bound individual frames.

Include the successful long takes. Of 357 measured rows, 67 spent over five seconds preparing and accounted for 552.16 of 875.95 preparation seconds. Start with street-corner (50.03 s over four measured takes), rehearsing-reactions (39.65 s over three measured takes) and powder-room (37.92 s over four). Among slow takes, prioritize mat-work (187.78 s over four), parkour (89.11 s over three) and driving-a-screw (74.67 s over four). Measure component costs before assigning the shared total.

| Completed row | Preparation ms | Sampling ms | Frames |
| --- | ---: | ---: | ---: |
| scene:mat-work:1 | 67103.51 | 2461.72 | 606 |
| scene:mat-work:0 | 46947.83 | 1649.09 | 606 |
| scene:mat-work:2 | 40940.05 | 1758.25 | 606 |
| trial:inchworm | 35028.61 | 118.84 | 256 |
| scene:mat-work:3 | 32793.08 | 1031.05 | 606 |
| scene:wine-toast:2 | 31674.94 | 42.81 | 96 |
| scene:snapshot:3 | 30485.54 | 355.77 | 383 |
| trial:sidePlank | 19132.18 | 102.36 | 241 |
| trial:plank | 10730.46 | 82.26 | 229 |
| trial:pushUp | 10642.29 | 61.96 | 253 |

These are [take observer](../../website/build/profileTypes.mts) measurements. Each scene includes all its motions once. Packing is separate. At this revision sampling included some reader setup. All four core-class and low-five takes were refused. Push-up-ladder and wardrobe-change each had three refusals and one timeout. Retain the [earlier terminal profiles](https://github.com/samchon/automovie/actions/runs/49102592263/job/151043896373) for localization only.

The [candidate inventory](motion-cost-candidates.md) includes the local profile, inputs, production paths and successful and failing unit workloads. Its side plank and push-up probes at `151f8acecb` with local edits traced zero full-body minimizations in 242 replay reads each. They did trace limb fitting. CI and the local probes agree on the dominant stage despite different contexts.

### Resolve the endpoint before fitting the curve

The 267 reach refusals represent 75 scene names with 258 takes and nine trials. In 210 rows the message contains additional lines. Keep all 1,684 lines for diagnosis and use only the first diagnostic for attribution. Normalize numeric array indices to [] after the performer and action. A later missing anchor can follow the original failure. These groups partition rows by observable symptom. Seconds include all earlier actions, retries and reporting, so they provide a triage order only.

| First axis | Rows | Elapsed s | First comparison |
| --- | ---: | ---: | --- |
| region | 54 | 2008.00 | 15 initial overlaps, 33 other probe or body overlaps, six site deviations |
| contacts[].target | 27 | 679.72 | 22 positional misses with 0.0° reported turn and five splitStep posture refusals |
| keys[].goal | 31 | 572.66 | 18 arm length limits, nine wrist orientation failures and four right elbow placement failures |
| duration | 40 | 535.56 | 27 hand pace retries, ten laid trajectories and three probe speeds |
| stances | 12 | 423.23 | Three sidePlank misses account for 299.68 s and one mountainClimber for 42.37 s |
| handles[] | 18 | 304.90 | Eleven pushPull and seven pushCart cases |
| keys[].angles | 17 | 161.55 | All stretch, inspect simultaneous joint and clearance constraints |
| Other axes | 68 | 716.30 | Preserve separate lean, stage, handle, grip, seat, particle and other diagnostics |

1. Limbs should derive the required effector pose from the world contact frame and the inverse local grip or palm transform at the event time. With position alone, leave orientation free only where the contract permits it. Compare the target and displayed socket in the same frame. The nine [fixed wrist refusals](../../packages/motions/src/internal/prepared-tracks/prepareFitHumanLimbKey.ts#L154) report 0.0 mm to one decimal place and 17.14° to 63.79° of angular error. Moving a curve control point cannot repair that orientation.
2. Test the shoulder-to-wrist distance against the two-link annulus at that instant. The 18 length refusals exceed the reported reach by 4 to 284 mm using rounded distances. Try a permitted change of shoulder, trunk or stance before solving the elbow branch. A fixed body and fixed target outside the permitted range require an explicit refusal. Never move the target to the reach boundary silently. Use [ozz two-bone IK](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d/src/animation/runtime/ik_two_bone_job.cc) for geometry, omitting target softening at a hard contact. Validate the transformed point and required rotation again after the final base and joint projection.
3. Brace should separate planted contacts, explicit event goals and generated swing guides. [Keyed support](../../packages/motions/src/internal/locomotion/prepareHumanKeyedSupport.ts#L292) concatenates settled and lifted targets and emits the same axis for both. Trace target role, support frame and active set before attributing a miss to a planted limb. Compare [support-key retries](../../packages/motions/src/internal/support-contacts/prepareSupportKeySolved.ts#L237) with a solve that places all required contacts together first. Optimize the guide and angular preferences only in the remaining freedom. Preserve mandatory swings, existing tolerances and refusal behavior on infeasible inputs.
4. Timing should join the admitted poses with piecewise cubic Hermite curves. Set the contact velocity to the support velocity during a hold and retain approach and release tangents across joins. Blend rotations on the shortest continuous branch. Adjust interior tangents or insert a knot only where a speed, clearance or silhouette check fails. Validate the event itself, both neighboring instants and extrema after composition. At a moving target evaluate its frame at the revised time after any retiming. Reuse an endpoint only when its dependencies remain unchanged.
5. [Arm planning](../../packages/motions/src/internal/arm-trajectory/solver/planHumanArmTrajectory.ts#L111) already tests the immutable starting pose before repair. For the 15 starting overlaps, profile work before that test and inspect prior placement. For the remaining overlaps inspect the first violating span. [Pace preparation](../../packages/motions/src/internal/action-placement/preparePaceHumanMotion.ts#L91) allows [two retries per group](../../packages/motions/src/internal/action-placement/REPLANS.ts). Nine final ratios display 1.000 despite passing the strict greater-than-one test. Capture full precision, cue span and source group at each attempt. Skip a repeated solve only if unchanged dependencies prove it would return the same result.

### A shared event for moving partners

Make the meeting time and contact frame the inputs to both paths. If a partner already has a prepared trajectory, evaluate its target site once at the event time. If both paths are unknown, solve one common frame from the authored target, reach envelopes and allowed stance motion during preparation. Compile both curves against it. For sustained contact share a moving frame over the interval and evaluate both local offsets at the requested time. A change of cue time, base, rig or target revision invalidates only dependent intervals. Avoid a table per pair per frame.

[Person aim](../../packages/motions/src/internal/human-performance-aim/prepare-human-aim-target/preparePersonAim.ts) reads a region one reaction interval earlier. Keep perceived aim separate from an authored contact constraint. Compare both against the actual displayed site at the event. [Available read time](../../packages/motions/src/internal/frame-composition/prepareAvailableHumanReadTime.ts) may cap the read while a partner is unresolved. [Demanded placement](../../packages/motions/src/internal/human-performance-reading/preparePlaceDemandedHumanPerformer.ts) requests outstanding actions during resolution and handles cycles. These are possible sources of different target frames. The CI diagnostics alone cannot establish that a particular miss came from delay or recursion.

During preparation, group mutually dependent events and resolve each group once before downstream actions. Bind the required site and bone chain as in the engine's [bone target reader](../../packages/engine/src/internal/actor-targets/prepareResolveBoneTarget.ts). During playback, asking for second 3 must require no visits to seconds 0, 1 or 2 of a kinematic track. Count nested target reads, duplicate (subject, site, time, revision) requests, demand depth, actions placed and full fits separately. Reject any fresh placement on a settled read. Compare a fixed partner, a moving partner with a known curve, a shared meeting and a continuous hold. Test second 3 first, then reverse and shuffle. Vary duration, action count and dependency depth independently.

A focused Node 24.18.0 probe on 2026-12-13 at 22:25:35 KST on `d072c70506` counted time accessor calls with ordered entries 0 through n − 1. It invoked the actual [placement lookup](../../packages/motions/src/internal/action-placement/prepareFindEnteredHumanSegment.ts), [first-after search](../../packages/engine/src/internal/keyframes/keyframeSearch/prepareFirstAfter.ts) used by [settled lookup](../../packages/motions/src/internal/action-placement/prepareFindSettledHumanSegment.ts) and [segment search](../../packages/engine/src/internal/keyframes/keyframeSearch/prepareSegment.ts) without a hint. All selected the same segment in these cases.

| Entries | Placement at 3.25 s | Placement at n − 1.25 s | Each engine search at either time |
| ---: | ---: | ---: | ---: |
| 16 | 13 | 2 | 4 |
| 256 | 253 | 2 | 8 |
| 4096 | 4093 | 2 | 12 |

These counts measure lookup, excluding pose evaluation and index construction. [Display](../../packages/motions/src/internal/frame-composition/prepareReadHumanDisplay.ts) switches to the settled index when available. Retain the inexpensive tail check during construction. If earlier reads dominate, test a maintained index that preserves later-placement precedence at equal or out-of-order entries. Uniform spans permit O(1) arithmetic lookup. Irregular clocks already support O(log n) seeking and constant work near an accurate hint. Polynomial evaluation is constant work per selected channel. A moving chain still costs work proportional to its required bones.

### Separate workload from invalid or unavailable inputs

- The remaining 129 refusals comprise participant (32), base (26), parameter (26), affordance (21), cut (16) and error (8). Twenty-four participant rows first report an absent anchor. Inspect the producing action and cue order before changing motion code. All eight error messages report an undefined time read across cardio-corner and a-motorcycle-ride. The engine auditor traced these to an empty event list at [basePrepareSeating](../../packages/motions/src/internal/base/basePrepareSeating.ts#L45). After `6262826313` the auditor reported different default refusals in the two scenes. Replay all takes before claiming the eight cases resolved. They are classified as refused by the worker.
- The 24 refused standalone trials include eight base mismatches (airborne, immersed, seated or lying entry) and seven parameter rejections, together taking about 0.64 s. Check their required inputs first. Compare a corrected fixture separately against the same motion and preserve the invalid case as a refusal regression. The nine reach trials took 21.92 s together. Pair them with corresponding scene cases to isolate composition effects.
- The 224 missing rows comprise six scenes without published takes, 181 motion names without a standalone trial or scene take and 37 unstaged entity laws. They have no runtime measurement. The [worker](../../website/build/profileWorker.ts) adds fixtures only for uncovered names. Adding fixtures alone cannot correct a covered but invalid trial.
- Each of the 21 [timeouts](../../website/build/profile.mts) exhausted a running take's 120 s deadline. The final cost is censored. Capture the last stage, action ID, attempt number and monotonic elapsed time in the parent before termination. Revision `d072c70506` adds interrupted-stage reporting and independent alternative fixtures. Check the next artifact for the failed phase and keep the completed timing fields empty on refusals. Compare push-up-ladder take 1 against its three refused siblings and wardrobe-change take 1 against its three refused siblings. Weapon-related cases contribute only to overall inventory accounting.

### Limits on possible savings

Using the 6e5eef9ea8 profiles, for a measured share f accelerated by a factor k, the predicted stage speedup is 1 / (1 − f + f/k). This assumes proportional CPU samples, the same inputs, unchanged work elsewhere and no extra validation, retries or memory cost. The last column assumes complete removal. Nested rows overlap.

| Local plan scope | Side plank and push-up shares | If twice as fast | Ceiling |
| --- | --- | --- | --- |
| Body fit | 7692/8233 and 3521/3782 | 1.88× and 1.87× | 15.22× and 14.49× |
| Support descent | 5500/8233 and 2067/3782 | 1.50× and 1.38× | 3.01× and 2.21× |
| Jacobian | 2795/8233 and 1292/3782 | 1.20× and 1.21× | 1.51× and 1.52× |
| Gram self time | 2445/8233 and 645/3782 | 1.17× and 1.09× | 1.42× and 1.21× |

Even zero-cost sampling could save only 0.53% of preparation plus sampling for the CI side plank and 0.58% for push-ups. At high replay counts the balance changes. Price a table by comparing its build cost with the saved time per read times the actual number of reads. Include storage and random seeks. A direct curve wins when the table cannot pay for itself.

## First changes to evaluate

Paths below start at [motions internal](../../packages/motions/src/internal). Numbers follow the inventory. The [solver study](../oss/solver-speed.md), [sampling study](../oss/precompute-sampling.md), [solve anatomy](../optimization/solve-structure.md) and [earlier plan](../optimization/plan.md) explain the original choices. The following proposals are experiments. No speedup in this plan has been verified on a changed build.

### 1 and 2. Support preparation by brace

1. At `support-contacts/prepareSupportKeySolved.ts` and `prepareSupportStep.ts`, record distinct contact sets, fallback attempts and accepted seeds. The probes counted 29 and 23 minimizations. Reuse an admitted hold only for identical rig, support surface, contacts, goals, entry state, bounds and branch preference. For a changed target, try a root curve and [ozz two-bone geometry](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d/src/animation/runtime/ik_two_bone_job.cc) for the planted limb. Interpolate admitted neighbors only within the same contact interval. Preserve the pole direction and endpoint velocities. Test the resulting pose against the existing admission rules before invoking the general solver. Avoid generating a dense track to decimate later. Reject foot drift, elbow flips and flattened weight transfer.
2. At `body-fit/prepareHumanBodyFitFit.ts` and `prepareSupportDescent.ts`, separate recovery from the primary solve. The original probes counted 1,569 and 891 interior runs with 76,302 and 41,838 direction solves. Revision `5f2b0e5989` already uses support-only residuals and supplies zero derivative columns for locked axes. Measure remaining free probes and convergence before adding analytic columns. Use exact derivatives only where coupled projection preserves them. Compare seed and best feasible iterate under the same merit. [dm_control IK](https://github.com/google-deepmind/dm_control/blob/main/dm_control/utils/inverse_kinematics.py) checks progress against step size. Use stagnation to switch strategies with a preserved fallback. Never accept an unresolved residual. Follow the [stagnation study](../optimization/fail-fast.md) for failure cases.

If primary solves still dominate, compare [OSQP vector and matrix updates](https://github.com/osqp/osqp/blob/master/src/osqp_api.c) with `sequential-convex/prepareHumanSequentialConvexMinimise.ts` and `quadratic/prepareHumanQuadraticInteriorRun.ts`. Retain symbolic structure while row identities and sparsity agree. Recompute numeric factors when coefficients or interior scaling change. Preserve the existing penalty-only linearization reuse. [Ceres](https://github.com/ceres-solver/ceres-solver/blob/85331393dc0dff09f6fb9903ab0c4bfa3e134b01/internal/ceres/line_search_minimizer.cc#L317-L334) illustrates reuse at an unchanged point. Avoid paying for a new solver backend until these counts justify it.

### 5, 6 and 7. Preparation across segments and subjects

5. Timing owns `limb-swivel/settleHumanSegments.ts`. Earlier terminal profiles spent 86.9% of mat-work and 81.5% of core-class under settlement, including child solvers. Count actual preparation callbacks across provisional and final placement. The existing begun guard covers one traversal. Apply the same unchanged-input rule as Ceres to segment dependencies. Preserve local curves under a rigid placement only when all external references transform together. Recompute changed anchors, contacts, timing and downstream dependents. Check cuts, repeated entries and partner handoffs.
6. Limbs owns `reach-placement/prepareHumanKeptReach.ts` and `arm-trajectory/solver/repairHumanArmTrajectory.ts`. Low-five spent 85.9% of its earlier terminal window in repair. Revision `b26415a429` already shares the arm group and distinguishes pace from obstruction. The repair merges overlapping windows within each margin. Count remaining overlap across margins two and four and across refinements. Reuse fixed station geometry. Seed a larger window from valid smaller spans only if neighboring velocities and boundary poses agree. Prefer one smooth approach, hold and release when admissible. A changed partner path invalidates the affected span. Check hand alignment, speed and joins.
7. Limbs owns `collider-audit/auto-movie-motion-human-audit-tangle/prepareArm.ts`. Wardrobe-change spent 22% self time in scoreDirection. Even eliminating it saves at most 22% of that terminal interval in isolation. Borrow the conservative overlap test from [Box2D](https://github.com/erincatto/box2d/blob/main/src/broad_phase.c). Use existing 3D bounds expanded by the relevant margin and prebind local probes. For a few fixed neighbors a direct list can avoid tree maintenance. Transform once per surviving rigid pair. Preserve both directions and exact near-boundary scoring. Check grazing sleeves and crossed arms.

### 3 and 4. Repeated work in time(t)

3. Limbs owns `arm-trajectory/kinematics/prepareHumanArmOvershootRoom.ts` and `pose-clearance/prepareHumanShapeFraming.ts`. The historical side plank recorded 3,078 framing and 3,078 distance factory calls. Push-ups recorded none. Like [ozz sampling](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d/src/animation/runtime/sampling_job.cc#L393-L459), bind immutable data once. Local `95e101113a` already looks up obstacle readers with a fallback. Count misses by shape and attachment epoch. Keep the live pose transform and test swapped attachments, transformed hulls and reverse reads. A fixed shape needs no time table.
4. Limbs and timing should inspect `part-composition/compose-human-segment/prepareDisplay.ts` and `prepared-track-sampling/prepareClosePreparedLimb.ts` with website at the engine boundary. The 1,144 and 1,068 rig calls include live placement. [Chain fitting](../../packages/engine/src/internal/motion-chain/prepareChainFitAt.ts) already accepts fixed rig data. Count missing bindings separately. Compare direct evaluation of already closed tracks with two-bone correction for moving endpoints. Use a curve only when its parent, branch and target are determined. Keep live refitting for external overrides. Inspect elbow continuity near extension, wrist twist and foot lock through moving parents.

### 8 to 10. Measure before specializing

8. Limbs owns `reach-placement/prepareFixedHumanReachLower.ts`. Count knee and pitch pairs entering each test. Use triangle reach bounds from two-bone IK before constructing tracks when the shoulder range is provably bounded. Rank plausible poses by a closed-form estimate and retain the original choice policy. Reject only provably impossible poses. Check the original time grid for survivors until a continuous bound covers the entire interval. Test bent knees, floor clearance, wrist holds and barely feasible refusals.
9. Timing owns `arm-contact/surface/prepareHumanArmFollowFollower.ts`. Count zero corrections, 30 Hz knots and calls to paceOver. Return the planned path directly if no perception or carried correction can affect the whole span. Else pin onset, release and relaxation. Compare adaptive knots against the reference, including extremal deviations between keys. [ozz optimization](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d/src/animation/offline/animation_optimizer.cc#L264-L280) reduces existing keys. Generating only necessary knots can save preparation too, provided the correction history remains equivalent. Use adjacent weighted values with a direct index on uniform spans or [three.js interval search](https://github.com/mrdoob/three.js/blob/7817146e973c0c02deb8f854665f920e9d36a277/src/math/Interpolant.js#L87-L235) on irregular spans. Avoid shared mutable cursors. Keep the full sequence for stateful feedback without an error bound.
10. Timing owns `soft-prop-boundary/solve-human-performance-soft/prepareSettlement.ts` with website on the integration boundary. Count backwards preparation requests, recomputed prefixes, active particles and retained bytes. Schedule independent requests in ascending order. If dependencies force rewinds, compare the cost of [MuJoCo-style state snapshots](https://github.com/google-deepmind/mujoco/blob/main/src/engine/engine_support.c) including velocities, loads and anchor epochs with replay. Skip a static interval only when the state stays at equilibrium. Preserve load-bearing integration through grip changes. The display reader already blends neighboring positions. Reduce display keys alone where bounded, checking sag, overshoot, grip timing and hand loads independently.

## Before the development pass

Close the research round on one source revision. Read [the new profile](https://github.com/samchon/automovie/actions/runs/49115520550) when complete and reconcile the changed fixture IDs and timing boundaries. Select one completed, one refused and one interrupted take per affected family where available. Account for unavailable combinations. Keep the deadline and record the last reached phase. Distinguish the time to compute a meeting, solve a key, fit a curve and sample the displayed pose.

For paired actions, measure actual demand calls and depth on a moving partner and a mutually dependent group. Compare supplied and computed meetings. For supports, count direct admissions, retries per key, descent steps and active matrix dimensions. The current measurements establish fitting cost but do not determine the fraction removable with a direct expression. For correction tables, count real uses of the no-perception branch. Keep unmeasured speculative rewrites out of the implementation batch.

Freeze the comparison inputs and acceptance checks before edits. Develop each selected cause across its producer and all consumers together. Run the next verification round across the complete selected scope. The current deliverable is research only.

## Verification and decision

The support-only residual change in `5f2b0e5989` is included in the new probes. Compare `41bb56fcf8` on phase boundaries and pivot transitions. The profile artifacts predate both.

Local `3b59bc4315` moves display and reader binding into preparation in [TakeCompute](../../gallery/src/takes/package/TakeCompute.ts). Reprocess both revisions under the same observer before claiming a phase improvement. Compare the sum of preparation and sampling as a cross-check. Recheck grip changes in `9dc346ed4b` and obstacle binding in `95e101113a`. Engine `1bad125ae1` continues forward cloth reads. It does not establish that the independent boundary history in candidate 10 avoids every restart.

Use the [measurement order](../optimization/remaining.md) and [rebaseline caveats](../optimization/rebaseline.md). Verification should join all 16 shards by revision and index, require exactly one row per expected take and preserve the original missing category. Local `d0c8f547db` adds public fixtures and separates missing takes from motions. Compare like inputs only. Recheck Snapshot after `c3a8531bf5`, recovery after `8b2ff6d60a` and unloaded brace holds after `5533939ab5`. None explains the earlier CI timings.

1. Reproduce the inventory inputs on one pinned host. Use a cold run and at least five alternating warm pairs per case. Record CPU, wall time, allocations, peak retained memory, worker count and load. Report medians, ranges and exceptions. Separate fixture construction, plan, binding, sampling, packing and independent audits. Include green refusals and failed plans. Compare diagnostics, admitted duration and event order.
2. Collect counters separately from timing. For each cause compare identical bodies and props, a changed rig and contact boundaries. Exercise forward, reverse, repeated and shuffled reads. Compare all joints, silhouette, material contact, speed and velocity continuity at events and between them using existing tolerances. Inspect rendered approach, transfer, hold and release from front and side. Keep dense checks in verification where production can prove the same bound analytically.
3. Review the whole batch before changing implementation. Retain a change only when the relevant stage improves beyond observed variation, whole-take cost holds or improves, and existing correctness and visual gates pass. Report any increase in setup or retained memory. Use the shared type watch and focused regressions locally. Reserve full suites for CI.
