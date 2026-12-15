# Arm keys and transport cost

The [motion profile](https://github.com/samchon/automovie/actions/runs/49431912258) for PR head `70e51b568f` recorded merge revision `e4559efd5d` in artifact `16828994555`. Preparing `fixture:holdHandles` took 1,549.75 ms and sampling it took 13.20 ms. For `human:rideMotorcycle` the corresponding times were 1,323.84 ms and 28.24 ms. [Unit run 49431912189](https://github.com/samchon/automovie/actions/runs/49431912189), artifact `16830234362`, recorded 35.44 s for the one-hand selective set-down case and 11.88 s for `grip on`. These totals identify cases to recheck. Neither artifact times individual IK stages.

## When to measure the joint path

The [transport planner](../../packages/motions/src/internal/arm-trajectory/solver/prepareLaidHumanArmTrajectory.ts) fixes the ends at the entry, hold and return keys. A new reach or return needs the original joint path length to set its speed bound. A gap between holds uses the hold speed. Readmission and a supplied speed function already have bounds. A single interval has no interior pose to solve.

The [joint path](../../packages/motions/src/internal/arm-trajectory/kinematics/prepareHumanArmTrajectoryLay.ts) measures 48 intervals in the first carrier frame. That takes 49 placements per arm. When an analytic wrist path succeeds and the speed bound is known, omit this work. Otherwise use the same probe order and accumulation to derive the speed bound or invert distance for interpolation. Reuse the straight path table if a collision forces joint interpolation between the same endpoints. Each detour changes the path and requires a fresh table. Keep these tables local to preparation.

Share one minimum-jerk clock between wrist and joint paths. Preserve the moving carrier frames, contact constraints and sweep checks. Even a reachable pair of end poses can cross an obstacle between keys.

## When to solve a hold

Process [hold knots](../../packages/motions/src/internal/arm-trajectory/clearance/human-arm-seed/prepareHolds.ts) in time order. Reuse fixed poses and unchanged holds. Stop preparing contexts at the first refusal. At a moving target, check the [continued swivel](../../packages/motions/src/internal/arm-trajectory/prepareHumanArmSeedHold.ts) against the full contact model before predicting the next pose by differential IK. Prepare constrained optimization on the first seed that needs it and reuse it for the same anchor. The narrow admission query cannot supply the optimizer's 40 mm active set.

[ozz-animation](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/ik_two_bone_job.cc#L336-L376) exits before preparing two-link geometry when no correction is requested. [MoveIt 2](https://github.com/moveit/moveit2/blob/5399d2990c1836fbb4ec9b77d08b9d6cb10b3a4b/moveit_kinematics/kdl_kinematics_plugin/src/kdl_kinematics_plugin.cpp#L369-L386) tries the supplied seed before reseeding. AutoMovie keeps deterministic alternatives. [Ceres](https://github.com/ceres-solver/ceres-solver/blob/70d6efc7c7562865e8939afae5ef15846369b6b1/include/ceres/evaluation_callback.h#L66-L79) distinguishes a changed evaluation point from a request for derivatives. That distinction also applies when changing interpolation at fixed endpoints.

## Verification

Compare speed bounds, admitted poses, contacts, first refusal and reverse-order reads. Count work for the straight path, its retry and a changed detour separately. Compare matching completed profile rows by composition digest and report refusals and timeouts separately. The timing effect remains unmeasured.
