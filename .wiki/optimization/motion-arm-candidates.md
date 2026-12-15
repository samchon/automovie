# Arm candidate selection and steering clearance

The [unit run](https://github.com/samchon/automovie/actions/runs/49431912189) and [motion profile](https://github.com/samchon/automovie/actions/runs/49431912258) at PR head `70e51b568f` precede both changes below. Their durations cover complete cases. Neither run counts rejected solves or establishes clearance after a steering correction.

## Retain the first solution of the preferred goals

In [family selection](../../packages/motions/src/internal/arm-pose-planning/humanArmPlannedPlanned.ts), a preferred arm path can fail its first placement check and still succeed after retiming or repair. Solve that candidate before exploring alternatives. At `c39827be07`, exhausting a variable axis repeated the same failed solve, including its warnings. The second solve supplied the final refusal and the path for a slower retry.

Retain the failed result through this choice only. Publish its retry state, abort notification and group refusal together if no alternative is admitted. An admitted alternative must leave the rejected candidate's state private. Preserve warnings in evaluation order. A new span or changed goal requires a fresh solve. [MuJoCo's mj_forwardSkip](https://github.com/google-deepmind/mujoco/blob/da8449a12f4ced1b41fbb8418b863ef437037957/src/engine/engine_forward.c#L2628-L2653) illustrates the dependency rule for skipping a stage when all its inputs remain fixed.

## Check the changed steering path

In [car entry](../../packages/motions/src/internal/vehicle-transfers/prepareSteeringArm.ts), a new elbow swivel changes intermediate poses even when the lumbar angles stay fixed. At `15a78992e8` the lumbar adjustment flag also controlled whether the arm was checked. Keep the original support plan when both the trunk and arm stay unchanged. Check each changed path on the opening grid strictly inside its active interval, after the final grip has passed. Read hand position, attitude and clearance from the same resolved pose. The unmodified approach before grip closure is outside this check.

[OMPL's DiscreteMotionValidator](https://github.com/ompl/ompl/blob/8aac764d8497befd46c85908a9708999807b2926/src/ompl/base/src/DiscreteMotionValidator.cpp#L47-L137) assumes a valid start and checks the interpolated states as well as the endpoint. Here the support plan supplies the start and the existing door grid sets the sample times. This adds preparation work for a changed arm and cannot certify continuous clearance between samples.

## Repair contact height without an obstacle pair

At `bcfa66d6a6` the reflected court catch failed at 1.776 s with the palm 3.87 mm inside its site. A surface height violation can occur even when the arm's collision probes clear their allowances. The [evaluation](../../packages/motions/src/internal/arm-trajectory/solver/prepareHumanArmTrajectoryEvaluate.ts) marks this station in `placementFailing`. Selecting only `obstructed` stations skipped the signed distance constraint in the local solve. A later collision could also select a window that missed the earlier site.

Use all failing placements for [local repair](../../packages/motions/src/internal/arm-trajectory/solver/repairHumanArmTrajectory.ts). Retain the two- and four-station margins, fixed joins and full trajectory check. Only actual obstructions justify obstacle detours. This can add local solves for contact errors during preparation. Sampling retains the prepared trajectory.

[Drake's DistanceConstraint](https://github.com/RobotLocomotion/drake/blob/a09e1934c7efe9350ce61edb978375f6c9386862/multibody/inverse_kinematics/distance_constraint.cc) differentiates signed separation along the closest normal. Here the existing lift constraint uses the contact site's height as its lower bound. [MoveIt's validateAndImproveInterval](https://github.com/moveit/moveit2/blob/5399d2990c1836fbb4ec9b77d08b9d6cb10b3a4b/moveit_core/robot_state/src/cartesian_interpolator.cpp#L63-L109) preserves the adjoining poses when refining a failed interval. AutoMovie uses the existing frame grid and checks speed and both joins after repair.

The original catch log identifies only the largest placement failure. Check the reflected flight in both declaration orders and retain the unreachable-case refusal. If both departure times fail, compare the named hand and the failed instant against each candidate's reach, contact and secure times. The benefit to the court case and its preparation cost remain unverified.

## Batch verification

Count warm-start lookups on a pace refusal with an unreachable alternative. Check the chosen group, the single abort and the retained retry path. Exercise a steering correction with a displaced intermediate hand and a valid final grip. Compare the two sedan fixtures, projected channels and reversed reads. Report matched preparation costs separately from the number of newly admitted and refused cases.
