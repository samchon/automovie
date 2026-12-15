# Paired contact preparation

[Motion profile 49350451597](https://github.com/samchon/automovie/actions/runs/49350451597) and [website 49350451747](https://github.com/samchon/automovie/actions/runs/49350451747) ran on PR head `546d5aa0c1`. Compare the profile's artifact `16789362985` by take ID. It recorded 18 refused takes in scuffle, chokehold, stage-brawl, arm-wrestle and lifts-and-carries. The website also found 13.259 mm penetration between Val's middle finger and Tia's hand in farewell take 2 after preparation succeeded. The original log omitted the time, so it does not identify which gesture failed.

## Contact windows

Match an action's named event to the partner's clock. A stage slap passes its mark at `ready`, a shove lands at `ready`, and a lean peaks at `stroke`. A failed action can also remove its anchor. Check the producer's errors before changing downstream timing.

Shape a fist or flat hand on approach. Keep the full shape from `meet` through `rebound` and release on withdrawal. Ramping the fingers inside the dwell left the entered shape at both contact boundaries. The farewell check reads the entire pair trajectory and reports the time of the deepest penetration. Retain its 10 mm limit and the separate fist-center test.

For a staged miss, carry the authored offset with the displayed partner through the pass. Switching from delayed to live tracking at the cue can move the target discontinuously. For a forefinger contact, the digit's forward axis follows the palm normal. The shoulder determines the approach side and the downward guide determines roll. Check frontal presses and crown grips on both normal legs as well as at the held point.

## Coupled keys

The table gives the elbow plane. A wrist-centered sphere of forearm radius intersects that plane in a circle. Try the original reflected direction first, then the shoulder and palm directions. Test the requested elevation, its complement and the vertical limit of the shorter available reach. Each elevation admits at most nine elbow pairs. A pair must keep both measured elbow bearings and follow the same rotation about their displayed elbow line at both sway extrema, half press and pin. This increases worst-case preparation work. It adds no search to playback and does not prove infeasibility outside that finite candidate set.

For a supported walk, start the link from the reached hands above the gait. Preserve the actual grip or palm offset during wrist range projection. Read the largest residual over the gait keys and keep the 1 µm admission bound. The far hand uses its grip socket at the wrist and the near hand uses its palm on the back. For lifts, express every unattached wrist, bend and rotation in the same anchor frame as the root. Keep bone-relative targets local.

[ozz-animation 744eb9d, IKTwoBoneJob](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/ik_two_bone_job.cc#L109-L136) distinguishes a softened target from actual reach. Use the original material point for admission. [BlendingJob](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/include/ozz/animation/runtime/blending_job.h#L43-L55) separates joint weights from sampled transforms. The existing minimum-jerk tracks supply those weights for the digits.

## Turning a contact and continuing a guard

At `bcfa66d6a6`, the two shoulder presses reported neck penetration of 46.4 and 45.9 mm. The backhand reported a 36.8 mm forearm overlap with an upper arm and the poke a 62.3 mm thumb overlap with the spine. The first rejected plan does not identify which later retry failed. These distances describe the previous run.

[Drake a09e1934c7ef, PositionConstraint](https://github.com/RobotLocomotion/drake/blob/a09e1934c7efe9350ce61edb978375f6c9386862/multibody/inverse_kinematics/position_constraint.cc#L132) evaluates a point fixed in the moving frame. With wrist origin P, orientation Q and hand-local offset c, keep S = P + Qc and place a trial wrist at S − Q′c. Use this relation for the first biased slab turn and subsequent slab and cone trials. A ring still moves the site along its rim. The regression undoes a quarter turn about a 20 mm offset before requesting the bias.

When the incoming and projected hands fail, an unrestricted slab or cone can spend up to 23 further hand circles at 15 degree intervals. Turn about the projected local axis so the inclination stays admissible. Keep the bounded slab sector search separate. Each trial still has to pass actual forward kinematics, held rotation, collision, probe speed and swept connection checks. Stopping at the first viable circle limits preparation work but can miss feasible angles between samples.

Following the distinction between the requested and reached endpoint in the ozz-animation solver above, a plain world key whose alternate bend failed exact replay can try its own branch on the original moving base. Require a live seed, the original endpoint and requested rotation, and arm clearance. Retain the refusal if any check fails. Read the closing guard pose from the outgoing tracks so the next action cannot pull that key forward.

In the kickboxing takes the opening miss exceeded reach by up to 124 mm and the late novice kick by 150 mm. Start nine 120 mm steps apart and retain the three-step advance and later step. The switch kick had only 0.5 s to recover before the roll against a nominal novice recoil of 0.91 s. Allow 1.2 s after impact and hold guard for 0.8 s after the teep reaction before advancing. Check both transitions through foot replanting. The timing hypothesis and reach on the displayed moving bodies still need verification.

## Moving guards and leg keys

On `eca3e065bc`, playback session `3210` refused all four kickboxing takes. Three entered a guard with a bend that could not replay. The first moving miss exceeded arm reach by 69 and 155 mm in takes 1 and 2. A round kick exceeded leg reach by 176 mm in take 3. The failed plans never reached the foot replant check.

Use the guard weight to leave the entry pose. Fit the first head-relative destination at the ready instant. If the preferred bend has no replayable seed, try the jaw, outside and forward boundaries of a glove region one forearm radius across each direction. This adapts the bounded point in Drake `a09e1934c7ef`, `multibody/inverse_kinematics/position_constraint.cc`, to the existing guard dimensions. Testing three boundary points costs at most three extra arm fits per refused key and can miss an interior solution.

The two-link reach check follows the root-relative distance calculation in ozz-animation `744eb9d99f60`, `src/animation/runtime/ik_two_bone_job.cc`, `SoftenTarget`. Limit only automatic windup and follow-through positions to the reach sphere with the film refinement margin. Preserve authored chambers, impact positions and the drive tangent. Stage the opening at eight 120 mm shuffles and advance twice after recoil to bring the later shin target closer. Recheck all partner clearances and synchronization on the moving performers.

For a shin goal, leave the ankle free until the key fit. For the ball of the foot on a plane, keep the contact offset and allow a turn about the sole normal. The prescribed position curve and the rotation curve must both use the reached joint frames. Check both ankles after recoil, the contact site and the cost of extra turn trials. The new regression cases and the four takes await the batch run.

## Replaying the selected pose

At `7cd72809d2`, session `96280` refused all four kickboxing takes before playback. The guard and jab lost a replayable bend. In takes 1 and 3 the first fine approach key asked an 881 mm leg to reach 1013, 1023 or 1049 mm. An earlier refusal can remove a step and its anchors, so these distances alone cannot establish the final spacing. Keep the authored footwork and anchors.

For a refused guard, read the elbow and wrist together from the pose after joint limits. Refit that bend on the original trunk with the wrist inside the guard sphere, leaving one refinement interval for the final placement. Check clearance and the displayed wrist against the original radius before accepting a retry. This follows the common frame used by Drake [PositionConstraint](https://github.com/RobotLocomotion/drake/blob/a09e1934c7ef/multibody/inverse_kinematics/position_constraint.cc#L132). It adds at most one arm fit to the three existing boundary trials. The guard region does not apply to exact targets.

A socket can pivot while its material point stays fixed. The chain placer binds the effector rotation during preparation. If the selected rotation differs, prepare a placer for that rotation before replaying the branch and checking its material point. This extra setup applies only to an alternative bend with a changed socket rotation. Carry the fitted hand frame on contact-aligned drives. The shoulder's heading change and the axis-angle reader both use degrees.

For a reachable shin target with no explicit fold, solve the triangle from hip to knee to contact using the thigh and the contacted fraction of the shank. Extend the second edge to the ankle. This adapts the cosine law and pole plane in ozz-animation [ComputeMidJoint and ComputeStartJoint](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f60/src/animation/runtime/ik_two_bone_job.cc#L182). A triangle outside its geometric span still needs reach admission. Constrain generated drive keys in the moving hip or shoulder frame, leaving the authored chamber and impact unchanged. The displacement polynomial has zero endpoint derivatives, preserving the drive tangent. This costs one distance check per additional approach key and no sampling search.

## Pending batch verification

Read all four takes of each affected scene, including stage-slap. Compare all preparation findings, the displayed partner check, the supported walk at both endpoints and interior keys, and the elapsed preparation and sampling costs. Check the turning guard, pivoted socket, shin point, both pre-impact keys and both feet at recovery. Contact speed on the displayed limb and cost remain unverified. The old 1.9466 m error on the borne role at 0.517 s may also reflect an upstream bearer failure. Check the carrier before attributing it to a frame conversion.
