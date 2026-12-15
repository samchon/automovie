# Grip closure, shaft contact and tool transport

## Reproduce the failures

On `0d8b3aeaf3`, the [utensil test](https://github.com/samchon/automovie/actions/runs/49385631704/job/151995796554) reported 12.2° of left wrist error on the upper shaft grip at 0.8 and 2.6 s. The [website run](https://github.com/samchon/automovie/actions/runs/49385631640/job/151995795924) also refused floor strokes for reach, kitchen work for elbow speed and camera use for support clearance. The [profile](https://github.com/samchon/automovie/actions/runs/49385631634/artifacts/16807287293) records `f0935707cc`. Its scene totals cannot establish how much time pickup retries spent in closure.

## Preparation

[Grip acquisition](../../packages/motions/src/internal/grip/prepareAcquisition.ts) binds the site transform, rest socket, outgoing second, posture assembler and bone reader once for one hand and closure. A retry reads its own displayed arm and colliders. Only a change of grip kind requires a new digit solver. Opposed pads use their own material measurement. This follows the dependency split in [MuJoCo mj_forwardSkip](https://github.com/google-deepmind/mujoco/blob/da8449a12f4ced1b41fbb8418b863ef437037957/src/engine/engine_forward.c#L2628-L2653). A later closure or a different action owns a new reader.

For a cylindrical grip, the world contact is the wrist position plus its rotated local contact offset. Subtract the newly rotated offset from that same contact for each trial roll. When the nominal wrist lies past full extension, [reach admission](../../packages/motions/src/internal/limb-chain-placement/prepareAdmitHumanLimbReach.ts) first aligns the radial contact offset with the shoulder-to-site vector projected perpendicular to the shaft. This minimizes the shoulder-to-wrist distance over the roll circle. The plane alignment follows [ozz-animation IKTwoBoneJob](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/ik_two_bone_job.cc#L246-L280). A reachable wrist still needs an admissible elbow and replayable contact. The key search may try more turns on a clamped wrist.

[Support fitting](../../packages/motions/src/internal/held-prop/planHumanHeldSupport.ts) keeps the presenting arm fixed while placing the second hand. The prop pose, lead fingers and arm clearance then use the same pose. Rank ties in metres by multiplying the angular miss in radians by the hand length.

[Tool transport](../../packages/motions/src/internal/tool-use/prepare-tool-playback/retimeToolTransport.ts) reuses the arm planner's [TOPP-RA](https://arxiv.org/abs/1707.07239) timing for a speed refusal on a clear path. If the fixed clock cannot accommodate that time map, try the existing local repair. The replacement must meet the original full-grid bounds, continuous joint rates and working-face checks. A failed repair retains the original refusal.

## Free approaches and shared carries

At `38fb3d1e28`, unit session `54659` and gallery sessions `91331`, `50031` and `32814` exposed two different constraints. At 0.182986 s the pickup allowed 53.68 mm of translation against a 56.51 mm finger and thigh excess. In the ball receptions, misses of 42.9–44.2 mm and hand speeds of 6.69–7.52 m/s occurred 130–303 ms after the ball was secure. Advancing departure by 100 ms leaves that part of the carry unchanged.

For an external solid, the first witness belongs to the prop. The [overlap reader](../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory-overlap/prepareEmbedded.ts) keeps the second witness on the moving arm and the separation normal. [Free transport](../../packages/motions/src/internal/arm-trajectory/solver/prepareKeyedHumanArmTransports.ts) turns the hand about its wrist toward the displaced witness and translates the remaining distance. Check adjacent fixed keys for sweep and speed. Refit intervening free poses before checking the whole grid. A local normal can point into a second obstacle, so no proposal bypasses admission.

The [pickup projection](../../packages/motions/src/internal/pickup/projectPickUpApproach.ts) also varies hand orientation and two independent elbow swivels, one on either side of the obstructed pose. Clinical wrist curves store degrees. World rotations use radians in one exponential chart, with zero correction at a change of origin. Keep rejected clearance and velocity intervals active during the projection. The final reader still checks the full motion. If the spread alternative needs more time, preserve its original refusal object so group pacing can find it.

The design draws on three local checkouts under `D:/github/contributions`.

- [MoveIt 2, 5399d2990c18](https://github.com/moveit/moveit2/blob/5399d2990c1836fbb4ec9b77d08b9d6cb10b3a4b/moveit_core/robot_state/src/cartesian_interpolator.cpp#L63-L108) checks replay at the midpoint. Here each flank midpoint supplies a free key. Keep the closure and its socket fixed.
- [TrajOpt, 23335de0a682](https://github.com/tesseract-robotics/trajopt/blob/23335de0a6828163cebdd165dd440403a96d2dd7/trajopt/src/problem_description.cpp#L1212-L1232) constrains consecutive configurations. Differentiate the worst rejected interval on each side to bound the cost of the search.
- [Drake, a09e1934c7ef](https://github.com/RobotLocomotion/drake/blob/a09e1934c7efe9350ce61edb978375f6c9386862/planning/trajectory_optimization/kinematic_trajectory_optimization.cc#L667-L695) relates path velocity to duration. Here the flight clock fixes duration. Check composed joint rates as well as the prepared curves because inverse kinematics can amplify small changes.

On a failed stationary sphere reception, the [carry](../../packages/motions/src/internal/prop-interception/catch-object/prepareCatchCarry.ts) integrates a smooth velocity ramp, cruise and braking over equal thirds. The normalized peak drops from 15/8 to 3/2 at the cost of higher peak acceleration. Both hands and the displayed ball read the same centre. Both palms use one turn clock. The planner can roll each palm within its original band and track back from the final grip if a forward branch ends. The two arms still face a joint verdict. Neither the turn search nor the local pickup projection guarantees a feasible path.

## Outstanding checks

In the next batch, replay the same dinner, partner and ball takes. Compare finger clearance and both adjacent joint rates at each repaired key, including the dinner pickup in take 2. For each ball, compare both palm radii, hand speeds and interpenetration at contact, secured, both cruise joins and held. Confirm the original flight and capture times and the displayed transfer to the receiver. Preserve refusals from both attempts for any remaining failures. The new regressions and the original takes have not been run against these changes.

Run the shaft admission regression and the original utensil, camera, pickup, placement and tool cases with the batch. Compare unchanged compositions and seeds separately from any restaged take. Inspect both grips through the stroke, the camera lens and support through presentation, and the elbow and working point at both joins. Check laundry and dinner through the last placement after the producing actions succeed. No speedup or visual result has been verified.
