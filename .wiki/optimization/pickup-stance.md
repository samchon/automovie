# Stationary pickup stance and wrist replay

At `eca3e065bc`, gallery session `3210` refused all four ball-yard pickups. After the direct approach collided, three alternatives reported a wrist 1.242 m from a shoulder with 0.597 m of reach. The other reported a 3.124 s minimum span. Dinner take 2 reported a 0.06° wrist error against the 0.01° limit. The log identifies the failed key but does not distinguish acquisition from the later carry fit.

## Placement

Keep the first successful lowering toward the affordance. If the arm still misses, [pickUpStance](../../packages/motions/src/internal/pickup/pickUpStance.ts) gives the stance chooser the fitted wrist as the next aim. Use the same shoulder distances as a put-down, full arm length and the bend law's preferred reach. Refit the grasp on each lowered body because turning a grip shifts its wrist. The original turn and step remain available. Only stationary standing pickups try these extra lowerings.

The two-bone correction in ozz-animation `744eb9d99f60`, `src/animation/runtime/ik_two_bone_job.cc` (`SoftenTarget`, `ComputeStartJoint`), can rotate a limb toward an unreachable goal. A fixed grip cannot use a softened endpoint. [Fixed wrist admission](../../packages/motions/src/internal/hand-kinematics/prepareFitHumanFixedWrist.ts) checks the displayed position and rotation. For a rotation miss within one swivel sweep step, continue on the same bend branch at the selected and adjacent brackets with pronation free. An unconstrained elbow can also use the existing strain ranking. Keep the original refusal if no candidate passes. This bounds extra work during standing knee and pitch trials.

MoveIt2 `5399d2990c18`, `moveit_core/robot_state/src/cartesian_interpolator.cpp` (`validateAndImproveInterval`), checks Cartesian replay and validates another IK placement when interpolation misses. Here [planGrip](../../packages/motions/src/internal/grip/planGrip.ts) keeps the displayed base when binding the carry and reuses the material grip alternatives if that binding fails geometrically. Each alternative must support the translated stages and pass the existing finger contact checks.

## Timing and verification

The action clock replans only a single actionable duration refusal. For a stationary alternative with that sole failure, pass the original error through so the arm group can identify its own clock. The obsolete direct collision belongs to a different path. Scale reach, lift and return during replanning. Preserve preload and moving interception times.

Recheck motion session `36474` cases, the wrist and stance regressions, all four ball-yard and dinner takes, displayed contact, support, joint rates and preparation cost together. The new paths have no runtime or timing result yet. CI `49431912189` predates these changes.

## Stationary pickup retries

At `7cd72809d2`, gallery session `96280` reported a minimum carry time of 1.607 s for ball-yard takes 0, 1 and 3. Take 2 needed 3.124 s on the first span. The refused composition dropped its contact before the stationary replacement checked for closure. The next opportunity to read the failure came after placement, when the action clock was fixed. Dinner take 2 began seated and failed clearance before a stationary retry was eligible.

[Prepare the replacement](../../packages/motions/src/internal/pickup/preparePickUpReplacement.ts) before inspecting its contact. A refusal keeps its original error object so the pace planner can recognize the group. A successful placement reuses the prepared arm and retains the displayed finger check. Settlement still fits the digits to the wrist on the placed film.

The reach and carry share an action tempo. Each has its own group ordinal, so the carry can report a duration and reuse its own previous joint path. The load interval stays fixed and moving targets retain their interception clock. Ruckig `14c9814ff00e`, `include/ruckig/calculator_target.hpp` (`synchronize`), distinguishes the axes participating in time synchronization. MoveIt2 `5399d2990c18`, `moveit_core/trajectory_processing/src/time_optimal_trajectory_generation.cpp` (`computeTimeStamps`), applies velocity and acceleration limits to the active joints. Here the existing arm solver supplies the limit for each successive span.

Reading the deferred result during placement can cost an extra preparation when the placed film changes. Check refusal identity, independent carry state, closure, support, finger contact, retry count and preparation cost in the next batch. The new cases and gallery recovery remain unverified.
