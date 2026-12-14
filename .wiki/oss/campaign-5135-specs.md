# Campaign #5135 biomechanics and open-source algorithm specifications

This document records primary-source biomechanics and open-source algorithm specifications for Campaign `#5135` (`campaign/post-5016-convergence`, issues `#5128` through `#5134`, opened after PR #5016 merged at `613b6b9219`). Every numeric bound, commit SHA, file path and function name below was verified against peer-reviewed literature or local checkouts in `D:/github/contributions`.

## 1. Seated 90-degree flexed hip external rotation and abduction (`#5131` `hurdlerStretch`)

### Finding in current AutoMovie ROM

[HIP_FLEXED_EXTERNAL_ROTATION.ts](../../packages/engine/src/internal/humanoid-rom/HIP_FLEXED_EXTERNAL_ROTATION.ts) currently sets `twistFlexed = { flexion: 90, max: 58.9 }` by taking the goniometric population mean (`58.9°`) from Ore, Nasic and Riad (2020) Table 2 as a hard clinical ceiling. By contrast, [HIP_FLEXED_ABDUCTION.ts](../../packages/engine/src/internal/humanoid-rom/HIP_FLEXED_ABDUCTION.ts) sets `abductionFlexed = { flexion: 90, max: 60 }` to the upper AAOS 1965 bound (`45–60°`). Treating a sample mean as a hard upper bound rejects the more flexible half of healthy adults and rejects standard seated figure-four, cross-legged and hurdler-stretch postures when combined with a flat-ground `seat` normal lock.

### Peer-reviewed normative dataset

| Primary source | Posture and method | Hip flexion | Hip abduction | Hip external rotation (ER) | Notes |
| --- | --- | ---: | ---: | ---: | --- |
| Ore, Nasic and Riad (2020), Heliyon 6(8):e04713, Table 2 (`n = 74` lower extremities) | 90-degree flexed hip, passive/clinical goniometer | 90° | n/a | Mean `58.9°` ± `7.1°` SD (mean + 1.645 SD = `70.6°`, mean + 2 SD = `73.1°`) | Current AutoMovie constant used the mean (`58.9°`) instead of an upper normative bound |
| Ore, Nasic and Riad (2020), Heliyon 6(8):e04713, Table 2 (`n = 74` lower extremities) | 90-degree flexed hip, 3D motion analysis (kinematic model) | 90° | n/a | Mean `62.5°` ± `7.5°` SD (mean + 1.645 SD = `74.8°`, mean + 2 SD = `77.5°`) | Matches 3D skeletal kinematics more directly than handheld goniometry (ICC = 0.83) |
| Ganokroj et al. (2021), BMC Musculoskeletal Disorders 22:618, Table 3 | 3D motion analysis: figure-four sitting | 83.3° median | n/a | Median `55.2°` (males `53.6°`, females `56.9°`) | Current AutoMovie comment cites median only |
| Ganokroj et al. (2021), BMC Musculoskeletal Disorders 22:618, Table 3 | 3D motion analysis: cross-legged sitting | ~82–100° | Median `28.9°` (range `9.9–45.7°`) | Median `62.0°` (range `37.6–81.7°`) | Healthy adult cross-legged sitting reaches `81.7°` ER |
| Simoneau et al. (1998), J Orthop Sports Phys Ther 28(3):158–166 | Seated 90-degree hip/knee flexion, active ROM | 90° | n/a | Mean `36°` ± `7°` SD active (vs `45°` ± `10°` prone) | Active seated ER is lower than passive floor-assisted FABER/hurdler stretch |
| AAOS (1965) / Norkin and White (Measurement of Joint Motion) / Boone and Azen (1979, JBJS Am) / Roaas and Andersson (1982, Acta Orthop Scand) | Standard neutral / seated clinical goniometry | 0° or 90° | `45°` straight; `45–60°` flexed 90° (AAOS 1965; Cejudo et al. 2016, SporTK 5(1):35–46, Table 1) | `0–45°` active neutral/seated norm (`~45–50°` passive extended) | Unassisted clinical active/neutral baseline; not passive floor-loaded FABER |
| Kapoor et al. (2008) / Hemmerich et al. (2006, J Orthop Res) / Mulholland and Wyss (2001) | Healthy cross-legged floor sitting, 3D kinematics | Mean `91°` (range `82–100°`) | Mean `39°` (range `19–57°`) | Mean `49°` (range `42–58°`) | High-flexion ADL sitting also uses ~132–141° knee flexion and pelvic posterior tilt |
| Kouyoumdjian et al. (2012), Orthop Traumatol Surg Res | Adult supine, prone and seated total rotation arc | 0° and 90° | n/a | Supine ER `38.5°` (total arc `68.1°`); seated 90° total arc `78.5°` | Total rotation arc increases ~10° at 90° flexion vs extended supine |

### Recommended action for `engine` and `brace`

- Raise `HIP_FLEXED_EXTERNAL_ROTATION` in [HIP_FLEXED_EXTERNAL_ROTATION.ts](../../packages/engine/src/internal/humanoid-rom/HIP_FLEXED_EXTERNAL_ROTATION.ts) from the population mean (`58.9°`) to an upper healthy-adult normative bound supported directly by Ore, Nasic and Riad (2020) Table 2 and Ganokroj et al. (2021) Table 3: `70°` (goniometric `mean + 1.56 SD`, inside 3D MA `mean + 1.0 SD = 70.0°` and well below Ganokroj's observed healthy cross-legged upper range `81.7°`), or `73°` (`mean + 2 SD = 73.1°` goniometric / `mean + 1.4 SD` 3D MA). Keep `abductionFlexed = { flexion: 90, max: 60 }` (already at the AAOS 1965 upper norm; Cejudo et al. 2016 passive athletic PHA90° reaches `65–70°` only if needed after testing `70–73°` ER).
- In `brace` (`hurdlerStretch` in `packages/motions`), also check the anatomical seated pelvis pitch/roll in `AutoMovieMotionHumanFloorStretch.test.ts:76`: in a real seated hurdler stretch (Janu Sirsasana / FABER), the pelvis tilts slightly posteriorly and rolls ~5–10° toward the bent-leg side rather than locking the pelvis rigidly horizontal on a flat normal. Verify whether raising `twistFlexed` to `70–73°` alone closes the `71.5 mm` `soleLeft`-to-`thighInnerRight` residual or whether bounded seat roll (`<= 10°`) is also required.
- Applicability and limits: applies only to flexed hip external rotation (`flexion -> 90°`) where the iliofemoral and pubofemoral ligaments slacken (Kapandji; Ore et al. 2020). Do not raise extended (`flexion = 0°`) hip `twist` (`[-45, 45]`) or internal rotation (`-45°`), which remains ligament-limited across flexion angles.

## 2. Analytic clearance-arc arm trajectory seeding (`#5128` `StageFight` slap and `Grappling` `grab`/`hairPull`)

### Root cause in AutoMovie's current repair path

In [repairHumanArmTrajectory.ts](../../packages/motions/src/internal/arm-trajectory/solver/repairHumanArmTrajectory.ts#L38-L106), two structural restrictions trap close-partner (`0.45–0.55 m`) arm sweeps (`StageFight` slap, `Grappling` grab/hairPull) inside partner torso/head penetrations (`32.9–61.6 mm`):

1. Local repair windows only expand by `margin in [2, 4]` knots around obstructed indices, which is narrower than a full 31-waypoint arm sweep across a facing partner's torso/head cylinder.
2. Line 89 sets `free = !open && local.sites.every(...)`, so whenever a window contains an interior site or open tail, `prepareSeed` ([prepareSeed.ts](../../packages/motions/src/internal/arm-trajectory/clearance/human-arm-seed/prepareSeed.ts)) never runs at all, leaving TrajOpt SQP initialized strictly on the colliding straight-line joint interpolation (a well-documented local minimum in Schulman et al. 2014).

### Primary OSS references

- [trajopt](https://github.com/tesseract-robotics/trajopt) (`D:/github/contributions/trajopt`, commit `23335de0a6`, Apache-2.0): `ProblemConstructionInfo::readInitInfo` (`trajopt/src/problem_description.cpp:224-270`) supports `InitInfo::GIVEN_TRAJ` alongside `JOINT_INTERPOLATED` so collision-free homotopy seeds can replace colliding straight-line initializations before `CollisionEvaluator::CollisionsToDistanceExpressions` (`trajopt/src/collision_terms.cpp:341`) linearizes signed-distance constraints.
- [moveit2](https://github.com/moveit/moveit2) (`D:/github/contributions/moveit2`, commit `5399d2990c`, BSD-3): `validateAndImproveInterval` and `CartesianInterpolator::computeCartesianPath` (`moveit_core/robot_state/src/cartesian_interpolator.cpp:63-286`) subdivide and validate Cartesian waypoints against collision and jump bounds before optimization.
- [ompl](https://github.com/ompl/ompl) (`D:/github/contributions/ompl`, commit `8aac764d84`, BSD-3): `ompl::geometric::RRTConnect::growTree` and `solve` (`src/ompl/geometric/planners/rrt/src/RRTConnect.cpp:116-260`) plus `PathSimplifier::reduceVertices` (`PathSimplifier.cpp:124`) provide global probabilistic fallback when deterministic arcs fail.
- Schulman et al. (2014, IJRR 33(9):1251–1270, Section VIII-A) and Zucker et al. (2013, CHOMP, IJRR 32(9-10):1164–1193): straight-line joint seeds fail whenever an obstacle lies between start and goal in distinct homotopy classes; testing a small deterministic set of homotopy-distinct arc seeds before RRT-Connect avoids both SQP local minima and stochastic variance.

### Deterministic analytic clearance-arc seed algorithm for `limbs`

Before falling back to stochastic `prepareSeed` (`humanArmConnectConnect`) or failing SQP in `repairHumanArmTrajectory.ts`:

1. Identify the worst obstructed span `[a, b]` (or full segment between consecutive pinned sites `[p_start, p_end]`) and extract the worst penetrating obstacle witness `(p_arm, p_obs, n_out, depth)` at peak penetration frame `k_peak`, where `n_out` points from obstacle surface toward the arm (away from the partner torso/head axis).
2. Construct an orthonormal detour basis around the chord `c = normalize(w_end - w_start)` connecting start and goal wrists `w_start`, `w_end`:
   - `e_lat = normalize(n_out - dot(n_out, c) * c)` (outward witness normal orthogonal to chord; fallback to actor's lateral-outward shoulder direction `sideSign * actorRight` if collinear).
   - `e_up = normalize(cross(c, e_lat))` oriented upward (`dot(e_up, UP) >= 0`).
3. Generate 3 deterministic homotopy-distinct midpoint wrist candidates `w_mid` at `u = 0.5` (within the arm's reach sphere `|w_mid - S| <= 0.96 * (L1 + L2)` where `S` is shoulder position at `k_peak`):
   - Candidate 1 (outward lateral arc, canonical for slap/wide-hook around partner head/arm): `w_mid = 0.5 * (w_start + w_end) + (depth + r_clear) * e_lat` with `r_clear = 0.08` m (retry at `0.15` m if still obstructed).
   - Candidate 2 (elevated lateral-up arc, canonical for over-shoulder grab/hairPull): `w_mid = 0.5 * (w_start + w_end) + (depth + 0.08) * normalize(e_lat + e_up)`.
   - Candidate 3 (opposite lateral or lower-lateral arc when the partner's far arm blocks Candidate 1): `w_mid = 0.5 * (w_start + w_end) - (depth + 0.08) * e_lat + 0.05 * e_up`.
4. Solve each candidate midpoint analytically via 7-DOF swivel IK (choosing the swivel angle with maximum obstacle clearance on the feasible swivel circle at `k_peak`), linearly/Hermite-interpolate joint states `[q_start -> q_mid -> q_end]` across the span, and accept the first candidate whose worst penetration drops below `HUMAN_ARM_TRAJECTORY_TOLERANCE` (or pass the lowest-penetration candidate as `GIVEN_TRAJ` seed into `prepareOptimise`).
5. Only if all 3 analytic arc candidates fail to clear after SQP, widen the repair window to the full inter-site interval `[p_start, p_end]` and invoke `prepareSeed` (`humanArmConnectConnect` RRT-Connect) on every free sub-interval between pinned sites (not gated out by unrelated sites outside `[p_start, p_end]`).

### Applicability and limits

- Applies to open-chain single-arm and dual-arm transports around convex or cylindrical partner/self obstacles (torso, head, opposite arm) where start and goal configurations are themselves collision-free.
- Cannot rescue a penetrating start or goal hold (`readHumanArmRestInside`); those require shifting the contact site or base placement upstream.
- Keep `r_clear` bounded inside `0.96 * (L1 + L2)` so the midpoint stays strictly away from the full-extension elbow singularity where SQP Jacobians lose rank.

## 3. Analytic forearm pronation and wrist swing-twist decomposition (`#5129` `WeaponStageBlade` vertical cuts and `Firearm` `shot`)

### Biomechanical and mathematical basis

In human upper-extremity kinematics (Wu et al. 2005, ISB Recommendation, J Biomech 38(5):981–992; Kapandji, Physiology of the Joints Vol. 1; Ryu et al. 1991, J Hand Surg Am 16(3):409–419; Palmer et al. 1985, J Hand Surg Am 10(1):39–46):

- Axial forearm rotation (`pronation/supination`, `±90°` in `DEFAULT_HUMANOID_ROM.rightLowerArm.twist`, functional ADL `-60°` to `+40°` per Safaee-Rad et al. 1990) occurs at the radioulnar joint (`lowerArm` longitudinal axis), whereas the radiocarpal wrist (`rightHand`) is strictly a 2-DOF universal joint: flexion/extension (`[-80°, +70°]` ROM; `54°/60°` max ADL in Ryu 1991) and radial/ulnar deviation (`[-30°, +20°]` ROM; `17°/40°` max ADL in Ryu 1991), with zero axial twist (`twist: null` in [DEFAULT_HUMANOID_ROM.ts](../../packages/engine/src/internal/humanoid-rom/DEFAULT_HUMANOID_ROM.ts#L104-L113)).
- Any desired world hand orientation `R_hand` relative to the elbow frame `R_elbow` (with forearm longitudinal axis `u_forearm` in elbow local space) decomposes uniquely via swing-twist quaternion factorization (Grassia 1998, J Graphics Tools 3(3):29–48; Dobrowolski 2015, arXiv:1506.05481) into `q_rel = q_swing * q_twist` (or equivalently `q_twist_forearm * q_swing_wrist` in proximal-to-distal joint order):
  - Project `q_rel = (w, v)` onto the forearm longitudinal axis `a`: `p = dot(v, a) * a`, `q_twist = normalize(w, p)`.
  - Compute wrist swing `q_swing = q_twist^-1 * q_rel`, which lies strictly orthogonal to `a` (zero axial twist) and maps directly to wrist flexion/extension and radial/ulnar deviation without gimbal lock.
- Primary OSS references:
  - [ozz-animation](https://github.com/guillaumeblanc/ozz-animation) (`D:/github/contributions/ozz-animation`, commit `744eb9d99f`, v0.17.0, MIT): `IKAimJob::Run` (`src/animation/runtime/ik_aim_job.cc:86-194`) aligns a local forward axis (`tool.axis`) to the target direction first and applies twist (`twist_angle`) around that forward axis separately; `IKTwoBoneJob::ComputeStartJoint` (`src/animation/runtime/ik_two_bone_job.cc:225-296`) rotates the arm plane around the shoulder-to-wrist axis via `twist_angle` to bring the forearm into a ROM-feasible orientation for the wrist.
  - [pinocchio](https://github.com/stack-of-tasks/pinocchio) (`D:/github/contributions/pinocchio`, commit `b4a22836a5`, BSD-2): separates proximal revolute joint angles (`lowerArm` twist) from distal 2-DOF orientation projections rather than clamping Euler triplets independently after an infeasible wrist frame is fixed.

### Root cause and blueprint for `timing` (`WeaponStageBlade` 3 solo vertical cuts)

- Why the 3 remaining `WeaponStageBlade` vertical `above`/`below` cuts fail: when a weapon is mounted with `carried.right.rotation = IDENTITY`, the fixed grip frame maps `tool.axis × tool.edge` onto `+X_hand`, forcing a vertical blade plane (`above`/`below` cut) to demand ~43–85° of wrist radial/ulnar deviation (`rightHand.abduction` is strictly `[-30°, +20°]`) whenever the forearm is held upright.
- Analytic fix in [humanSwordLandingFrame.ts](../../packages/motions/src/internal/staged-motion/partner-sequences/humanSwordLandingFrame.ts) and [HumanSwordCutAt.ts](../../packages/motions/src/internal/staged-motion/partner-sequences/HumanSwordCutAt.ts):
  1. Treat forearm pronation/supination (`rightLowerArm.twist in [-90°, +90°]`) plus shoulder swivel (`IKTwoBoneJob` arm-plane twist) as the primary provider of blade-edge roll around `tool.axis`, rather than absorbing roll through wrist radial/ulnar deviation.
  2. For a vertical cut with `tool.axis` aimed along `run` and edge along `travel`, align the forearm-to-hand swing-twist frame so the large blade swing (`above`/`below` arc) lies in the wrist's wide flexion/extension + dart-thrower's plane (`[-80°, +70°]`, coupled with `±90°` forearm pronation/supination) rather than the narrow radial/ulnar deviation plane (`[-30°, +20°]`).
  3. Specifically, when evaluating candidate `(lean, turn)` frames in `humanSwordLandingFrame.ts`, decompose `q_elbow_to_hand = q_twist(u_forearm) * q_swing(wrist)` across feasible arm swivels and clamp/project any residual wrist deviation inside `[-30°, +20°]` by rotating the elbow swivel angle (`IKTwoBoneJob` twist) and allowing the blade's cone slack (`HUMAN_SWORD_CONE`) to rotate `tool.axis` within the admitted cut plane instead of fixing an unreachable `IDENTITY` grip frame first.

### Root cause and blueprint for `limbs` (`Firearm` `shot` recoil pitch `1.0°` vs `> 3°`)

- Why `AutoMovieMotionHumanFirearm.test.ts:178` (`A shot breaks, rises and returns`) achieves only `pitch(0.17) - pitch(0.10) = 1.0°` against the required `> 3°` muzzle rise (`FIREARM_POSES.recoil` authors a `10°` rise in [FIREARM_POSES.ts](../../packages/motions/src/internal/firearm/FIREARM_POSES.ts#L46-L54)):
  - Under `carried.right.rotation = IDENTITY`, the pistol bore points along the hand's radial/thumb-up plane, so pitching the muzzle upward (`+10°` recoil) maps almost entirely onto radial deviation (`rightHand.abduction` limit is only `+20°`, and `aim` already consumes nearly all radial-deviation headroom).
  - When `aim` pegs `rightHand` at its radial-deviation ceiling (`+20°`), the `recoil` key (`+10°` further upward pitch) is clipped by wrist clamping, leaving only `~1.0°` of residual rise from the `0.03 m` backward shoulder/elbow shift.
- Analytic fix for `limbs`:
  1. Check the exact swing-twist decomposition of `q_rel = q_elbow^-1 * q_hand` at `aim` (`t = 0.10 s`) vs `recoil` (`t = 0.17 s`).
  2. During `aim`, either pronate the forearm slightly (~15–25° via `lowerArm.twist`) or pitch the forearm/elbow elevation slightly upward (via arm swivel or shoulder flexion) so the wrist sits near neutral radial/ulnar deviation (`<= 10°`, leaving `>= 10°` of wrist headroom before the `+20°` ROM stop), or apply the recoil pitch rotation through elbow/shoulder elevation plus wrist extension rather than saturating the narrow radial-deviation axis.
  3. Verify `pitch(recoil) - pitch(aim) >= 7°` (matching the authored `10°` recoil between `7°` elite and `14°` novice in `FIREARM_POSES.ts:18-19`) with zero wrist ROM violation and clean return to `aim`.

### Applicability and limits

- Swing-twist decomposition is exact and singularity-free except at a `180°` flip of the forearm axis (`q_twist` norm `-> 0`), which lies outside human elbow and wrist ROM.
- Shifting blade-edge roll into forearm pronation and elbow swivel preserves the exact authored blade axis (`tool.axis`) and edge direction (`travel`); never relax the authored blade line beyond `HUMAN_SWORD_CONE`.
