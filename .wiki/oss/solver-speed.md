# Solver speed for body fit and arm trajectories

## What a known target determines

At [6e5eef9ea8](https://github.com/samchon/automovie/tree/6e5eef9ea897d1f9251986e21b0d083304d39471), an independently timed contact can often be placed directly. A known site can still leave choices about the posture, the approach and the time needed to get there. The measured slow preparations below spent most samples in fitting poses. No measurement here attributes that time to rediscovering a target or to unbounded mutual recursion.

### Resolve the contact first

For a foot striking a moving head at a known time `tc`, evaluate the other performer's prepared head frame at `tc` and compose the local contact frame. With a fixed effector offset and prescribed orientation, the requested end frame is `worldFromSite(tc) × siteFromContact × inverse(endFromContact)`. This is one transform calculation per distinct impact. A wrist reaching a handle follows the same rule. Reuse the result while the upstream plan, clock, contact frame and offset stay fixed.

| Input available | Work left |
| --- | --- |
| Frozen point on the incoming body | [freezeHumanReachTargets](../../packages/motions/src/internal/reach/freezeHumanReachTargets.ts) converts eligible self targets to world frames before trunk recruitment. Moving the shoulder during fitting leaves the point fixed. |
| Tracked site or sustained grip | [prepareHumanReachEffectorFrame](../../packages/motions/src/internal/reach-placement/prepareHumanReachEffectorFrame.ts) selects the live time or opening time and composes a local offset. Bind the upstream curve once and read it at the requested time. Freezing the clock alone does not prove the frame is computed only once. |
| Unknown impact time, sliding grip or coupled movement | Choose an interception time, a point on the allowed region or a common contact frame first. If the target path itself depends on the strike, separate the pre-impact path and reaction or solve the shared contact together. Reading one performer recursively through the other would leave the dependency unresolved. |

A scheduled goal can become unreachable when another surface intervenes. See [planned and observed contact](template-hints.md#planned-and-observed-contact) for direct and bounded intersection methods and [the AutoMovie path](template-hints.md#automovie-contact-resolution) for the limits of sampling.

### What a hand point and angle determine

If `C` is the world contact point, `Q` the full world hand orientation and `r` the local offset from the wrist to the contact, then `T = C − Qr` gives the wrist position directly. [preparePlaceHumanHandSurface](../../packages/motions/src/internal/hand-placement/preparePlaceHumanHandSurface.ts) rotates the offset and [placeHumanHandSurfaceOnBone](../../packages/motions/src/internal/hand-kinematics/placeHumanHandSurfaceOnBone.ts) subtracts it. A palm normal alone leaves roll unspecified. Different rolls can move the wrist for an offset off that axis.

Even a full hand pose can leave an elbow swivel free. With two 30 cm links and the wrist 40 cm from a fixed shoulder, the elbow lies 20 cm along the shoulder-to-wrist line and `√500 ≈ 22.36` cm from it. In an ideal arm with a spherical wrist, a change of elbow swivel can be offset by a wrist rotation that preserves the hand orientation. [Elias and Wen](https://arxiv.org/abs/2307.13122) describe this extra degree of freedom for seven-axis arms. The example is geometric. A particular rig can exclude some or all of those solutions.

For a direct candidate, keep the supported torso pose, read the shoulder from that pose, select a bend plane from the authored pole or entry pose, and solve the triangle below. With the forearm frame known, the wrist rotation relative to it is `inverse(Qforearm) × Q` in consistent joint frames. Check the rig's rest axes, twist limits and clearances. [prepareArmGoal](../../packages/motions/src/internal/reach-placement/prepare-human-reach-trajectory-arm/prepareArmGoal.ts) can request least strain when no pole is named. [Reach recourse](../../packages/motions/src/internal/reach/recourse.ts) can recruit a lean, turn, lowering, rise or step for an unreachable goal. Each choice changes the shoulder position. A deterministic policy can select one torso pose in advance. The hand pose alone does not specify that policy.

### Solve a two-link chain

Given a shoulder or hip `R`, wrist or ankle `T`, lengths `a,b > 0` and pole `P`, set `d = ‖T − R‖`, `u = (T − R)/d` and `v = normalize((P − R) − dot(P − R,u) u)`. For a reachable point and a defined bend plane, the middle joint is

```text
x = (a² − b² + d²) / (2d)
h = sqrt(max(0, a² − x²))
M = R + x u + h v
```

[prepareTwoBone](../../packages/engine/src/internal/motion-chain/prepareTwoBone.ts) checks the reach annulus `|a − b| ≤ d ≤ a + b` and the zero-distance case before dividing. Outside the span or at negligible distance it returns the unchanged chain with its span. It uses the current first link when the pole is absent, rejects a degenerate plane and tries both normal signs for a hinge. Without a bend direction the nondegenerate solutions lie on a circle. The projected pole selects a point on it. Joint limits, wrist rotation, a planted foot and obstacles can rule out that point.

[prepareReachSolve](../../packages/engine/src/internal/motion-chain/prepareReachSolve.ts) dispatches the explicit two-bone method. The constrained [hinged swivel reader](../../packages/engine/src/internal/kinematics/hinged-swivel/prepareHingedArmSwivel.ts) exposes a family of placements for a goal. Distinguish choosing a swivel from locating the target. [ozz-animation's two-bone job](https://github.com/guillaumeblanc/ozz-animation/blob/master/src/animation/runtime/ik_two_bone_job.cc#L169-L248) likewise computes the middle angle by the cosine rule and uses a pole to orient the plane.

### Prepare the curve and seek directly

Use timed knots for departure, a required clearance waypoint, contact, release and recovery as the motion requires. A waypoint specifies a position the motion must visit. An inflection is a change in curvature and can occur within a segment. A control point need not lie on the path.

For a rest-to-rest segment of duration `D > 0`, set `u = clamp((t − t0)/D, 0, 1)`. [Minimum jerk](../../packages/engine/src/internal/keyframes/motion-sampling/prepareMinimumJerk.ts) gives `p(t) = p0 + (p1 − p0)(10u³ − 15u⁴ + 6u⁵)`. Its peak speed on a straight segment is `1.875 ‖p1 − p0‖ / D` at `u = 0.5`. This bound covers that point only. A rotating hand can move a fingertip faster. Share velocity and acceleration at passing knots to avoid a stop at every waypoint.

[prepareHumanArmKnotPositions](../../packages/motions/src/internal/arm-trajectory/timing/prepareHumanArmKnotPositions.ts) binds quintic segments from position, velocity and acceleration at both ends. [ROS 2's trajectory controller](https://github.com/ros-controls/ros2_controllers/blob/master/joint_trajectory_controller/src/trajectory.cpp#L417-L482) also selects cubic or quintic interpolation according to the supplied derivatives. A sample at 3 seconds needs no sample at 0, 1 or 2 seconds. For fixed channel count the polynomial costs O(1) once the interval is known. [prepareSegment](../../packages/engine/src/internal/keyframes/keyframeSearch/prepareSegment.ts) bisects an irregular clock of K knots in O(log K) for arbitrary seeks. It also accepts a nearby hint. The arm knot reader calls it without a hint. This bound excludes live target reads, pose closure and collision checks.

## Where the work grows

These are local limits at `6e5eef9ea8`. They describe different branches and units. Multiplying all the rows together would miscount a preparation.

| Stage | Bound and exit |
| --- | --- |
| [Initial arm path](../../packages/motions/src/internal/arm-trajectory/solver/planHumanArmTrajectory.ts) | Reuse the supplied grid or insert at most one midpoint per interval, at most `2K − 1` stations for K input times. Check fixed entry penetration before seeding. An admitted initial path returns immediately. |
| [Held stations](../../packages/motions/src/internal/arm-trajectory/solver/prepareHumanArmTrajectoryTrajectory.ts) | Read goals and base pose for each held station. Equal consecutive fit inputs reuse the preceding arms. Clearance still depends on other moving geometry. |
| [Hold seed](../../packages/motions/src/internal/arm-trajectory/prepareHumanArmSeedHold.ts) | After earlier attempts and continuation fail, try at most [80 deterministic restarts](../../packages/motions/src/internal/arm-trajectory/HUMAN_ARM_SEED_RESTARTS_RESTARTS.ts) and stop on admission. The assumed basin volume used to choose 80 gives no measured success probability for a specific pose. |
| [Local repair](../../packages/motions/src/internal/arm-trajectory/solver/repairHumanArmTrajectory.ts) | Merge failing stations with margins of two, then four stations. Each solvable window gets one optimization and at most one alternate seed for a closed transport with no interior site. Skip widening when the window already covers the action. Recheck joins on the original grid. |
| [Partner clearance](../../packages/motions/src/internal/reach-placement/prepareHumanKeptReach.ts) | The partner refinement loop allows the initial plan and up to two replans with overlap times added as knots. Count actual new knots separately from repeat attempts. |
| [Sequential convex programming](../../packages/motions/src/internal/sequential-convex/prepareHumanSequentialConvexMinimise.ts) | At most [five coefficient passes](../../packages/motions/src/internal/sequential-convex/HUMAN_SEQUENTIAL_CONVEX_DEFAULTS.ts), including the first. Each allows up to [40 arm iterations](../../packages/motions/src/internal/arm-trajectory/timing/human-arm-optimiser/TRAJECTORY.ts) or [50 body iterations](../../packages/motions/src/internal/body-fit/HUMAN_BODY_FIT_SEQUENTIAL_CONVEX.ts). An iteration limit or failed step exits the outer loop. Only convergence with excess residual starts another available pass. |
| Trust region and quadratic program | Each rejected trial multiplies the box width by 0.1 until acceptance, failure, convergence or the minimum size. Accepted steps can expand it by 1.5. Multiple quadratic solves can share one linearization. The [body interior solver](../../packages/motions/src/internal/quadratic/prepareHumanQuadraticInteriorRun.ts) permits 100 updates with a final residual check. |

[TrajOpt's outer loop](https://github.com/tesseract-robotics/trajopt/blob/master/trajopt_sco/src/optimizers.cpp#L688-L767) has a similar separation of penalties and trust-region steps. In AutoMovie the [body fitter](../../packages/motions/src/internal/body-fit/prepareHumanBodyFitFit.ts) can separately attempt support recovery from its seed when a coupled hand support fails. A bounded solver can dominate time when many contacts or candidate paths invoke it.

### What can be skipped

[Transport timing](../../packages/motions/src/internal/arm-trajectory/timing/prepareHumanArmTrajectoryTransports.ts) uses the measured pace ratio between adjacent pins. A free span can be retimed. [The planner](../../packages/motions/src/internal/arm-trajectory/solver/planHumanArmTrajectory.ts) may also try local speed repair for a fixed cue. Changing the clock can move an arm into an obstacle, so evaluate the changed path at the new times.

[The arm optimizer](../../packages/motions/src/internal/arm-trajectory/timing/human-arm-optimiser/prepareOptimise.ts) retains its linearization while the iterate is identical. [The sparse solver](../../packages/engine/src/internal/quadratic-program/prepareSparseQuadratic.ts) reuses its elimination tree for a matching conic row pattern and its initial factor across consecutive right-hand-side updates. [OSQP](https://osqp.org/docs/interfaces/python.html#update) and [Clarabel](https://github.com/oxfordcontrol/Clarabel.rs/blob/b6aa0421ec818a31c7f26ada8f6cef2558c768bf/src/solver/implementations/default/data_updating.rs#L82-L106) likewise distinguish matrix values from sparsity. Matching sparsity alone cannot justify reusing numeric factors after the Jacobian changes.

[Ipopt's acceptable termination](https://coin-or.github.io/Ipopt/OPTIONS.html#OPT_acceptable_iter) treats a sequence of sufficiently accurate iterates as success. [dm_control's IK check](https://github.com/google-deepmind/dm_control/blob/main/dm_control/utils/inverse_kinematics.py#L168-L184) compares residual and update magnitude. Neither proves that future penalty passes must fail. A plateau can precede a successful step. Compare proposed exits against the complete trace, including eventual successes, before changing refusal behavior.

## Measurements and limits

| Evidence | What it establishes |
| --- | --- |
| Local Node 24 probes on 2026-12-13 KST at `151f8acecb` with concurrent edits, average male fixture, two-second left side plank and two wide push-ups | Side plank and wide push-ups took 20.83 s and 10.16 s to prepare in one run. Separate profiles placed 9,900/10,742 and 4,359/4,755 samples under body fit. Separate coverage counted 29 and 23 minimizer calls and 1,569 and 891 interior runs. Neither replay invoked that minimizer in 242 reads. The counts do not identify equal input sets. |
| Arm geometry probe, 2026-12-13 22:13 KST, working tree preceding `95e101113a` | A Node 24 in-memory probe used 45 obstacle shapes from the `m-average` fixture, right arm solving with the left present. Across 242 poses translated 0.1 mm per step, rebuilding readers took 35.71–41.26 ms for the reads and 0.014–0.133 ms for setup. Binding by shape identity took 16.89–18.64 ms for reads and 0.291–0.396 ms for setup. The two runs per mode counted 10,890 local preparations during each unbound pass versus 45 at setup and zero during each bound pass. |
| Geometry cross-check in the same probe | The sum of each center's x coordinate plus its radius matched across runs. Posed frames and segment distances agreed at the first and last poses and for cloned shape identities. This isolates [shape binding](../../packages/motions/src/internal/arm-trajectory/kinematics/prepareHumanArmObstacleShapes.ts) from changing transforms, as in [FCL's collision object](https://github.com/flexible-collision-library/fcl/blob/master/include/fcl/narrowphase/collision_object.h#L132-L139). It does not measure whole-action speedup. |

The profiles locate expensive work after the task has supplied goals. The shape probe proves one case of repeated preparation with unchanged geometry. A claim that most solver time repeats identical target searches still needs counts keyed by target frame, base pose, constraints, clock and candidate configuration. These historical probes were not rerun at `6e5eef9ea8`.

## Research priorities

1. Record the target's source, local offset, time and dependency direction. Measure target resolution separately from constructing the pose. If a target is independently available, resolve it before fitting the receiving limb.
2. Compare the direct two-link pose and a curve through the required events against the actual contact, joint, speed, support and collision constraints. Record the first failed condition. Inspect between knots as well as at the events.
3. Count distinct input sets, newly added stations, candidate poses, optimization windows and rejected trials per failed condition. Separate unchanged preparation from repeated evaluations at different configurations. Profile setup, forward reads and random seeks separately.
4. Apply [solver-specific experiments](../optimization/solve-structure.md) only to the remaining measured costs. Check the same successful and refused inputs, final residuals, contact times and deterministic replay. Use the [optimization plan](../optimization/plan.md) for sequencing.

The [earlier OSS survey at 6e5eef9ea8](https://github.com/samchon/automovie/blob/6e5eef9ea897d1f9251986e21b0d083304d39471/.wiki/oss/solver-speed.md) retains the literature on IKFast, TRAC-IK, qpOASES, Crocoddyl and GPU batching. Its hardware timings and adoption ranking do not establish the cost of solving an AutoMovie contact.
