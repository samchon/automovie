# Stationary pickup stance and wrist replay

At `eca3e065bc`, gallery session `3210` refused all four ball-yard pickups. After the direct approach collided, three alternatives reported a wrist 1.242 m from a shoulder with 0.597 m of reach. The other reported a 3.124 s minimum span. Dinner take 2 reported a 0.06° wrist error against the 0.01° limit. The log identifies the failed key but does not distinguish acquisition from the later carry fit.

## Placement

Keep the first successful lowering toward the affordance. If the arm still misses, [pickUpStance](../../packages/motions/src/internal/pickup/pickUpStance.ts) gives the stance chooser the fitted wrist as the next aim. Use the same shoulder distances as a put-down, full arm length and the bend law's preferred reach. Refit the grasp on each lowered body because turning a grip shifts its wrist. The original turn and step remain available. Only stationary standing pickups try these extra lowerings.

The two-bone correction in ozz-animation `744eb9d99f60`, `src/animation/runtime/ik_two_bone_job.cc` (`SoftenTarget`, `ComputeStartJoint`), can rotate a limb toward an unreachable goal. A fixed grip cannot use a softened endpoint. [Fixed wrist admission](../../packages/motions/src/internal/hand-kinematics/prepareFitHumanFixedWrist.ts) checks the displayed position and rotation. For a rotation miss within one swivel sweep step, continue on the same bend branch at the selected and adjacent brackets with pronation free. An unconstrained elbow can also use the existing strain ranking. Keep the original refusal if no candidate passes. This bounds extra work during standing knee and pitch trials.

MoveIt2 `5399d2990c18`, `moveit_core/robot_state/src/cartesian_interpolator.cpp` (`validateAndImproveInterval`), checks Cartesian replay and validates another IK placement when interpolation misses. Here [planGrip](../../packages/motions/src/internal/grip/planGrip.ts) keeps the displayed base when binding the carry and reuses the material grip alternatives if that binding fails geometrically. Each alternative must support the translated stages and pass the existing finger contact checks.

## Timing and verification

The action clock replans only a single actionable duration refusal. For a stationary alternative with that sole failure, pass the original error through so the arm group can identify its own clock. The obsolete direct collision belongs to a different path. Scale reach, lift and return during replanning. Preserve preload and moving interception times.

Recheck motion session `36474` cases, the wrist and stance regressions, all four ball-yard and dinner takes, displayed contact, support, joint rates and preparation cost together. The new paths have no runtime or timing result yet. CI `49431912189` predates these changes.
