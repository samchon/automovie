# Pose tolerances

Give the solver, the interval check and the verdict the same value for a quantity.

| Quantity | Value | Applies to | Source |
| --- | --- | --- | --- |
| Limb target reached | 0.0001 m, at most 12 iterations | The end of a limb solved by itself | Unreal Engine 5.8 `FAnimNode_LegIK::ReachPrecision`, `MaxIterations`; IK Rig `LimbSolver.h` |
| Whole-body target reached | 0.001 m, at most 30 iterations | A target that several joints outside the limb also serve | Unreal Engine 5.8 `FBIKShared.h` |
| Whole-body passes | 20 fixed passes, no residual test | A solve that shares targets between the trunk and the limbs | Unreal Engine 5.8 `PBIKSolver.h` |
| Joint limit | 0.001 rad | An angle past its range | Unreal Engine 5.8 `PBDRigidsSolver.cpp`, angular joint limit deadband |
| Planned balance | 0.01 m inside the edge of the support | The planned center of pressure of a moving body | IHMC `CoPTrajectoryParameters` |
| Balance failure | 0.15 m outside the feet, the next step included | The capture point of a moving body | IHMC `WalkingFailureDetectionControlModule` |

## Accept the best pose

When a target lies beyond a limb, straighten the limb toward it and report the remaining distance. Refuse only when that distance exceeds the consumer's tolerance after the root and the trunk have moved within their ranges.

## Hold balance

A capture point leaves the standing foot in the middle of an ordinary step. Limit it only where the motion ends or rests, never at each instant.

- For a static hold, keep the center of mass over the support.
- For a moving body, keep the center of pressure over the support across the planned motion.
- On a violation, move the pelvis, the timing of the lift or the step before refusing.
