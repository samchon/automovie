# Riding, steering and ball reception

At `70e51b568f`, [unit job 152158948017](https://github.com/samchon/automovie/actions/runs/49431912189/job/152158948017) rejected the average male driver's final steering pose. The [profile](https://github.com/samchon/automovie/actions/runs/49431912258) measured all eight car variants. Keep the body-specific unit cases alongside those variants.

## Driver entry

The original seated posture put the right upper arm 24.5 mm into the spine at 3.3 s. All 360 prescribed swivel candidates failed. The best collision candidate still penetrated 12.42 mm against a 1 mm bound. Changing the lumbar joint alone yielded feasible endpoint samples in the investigation. Those samples did not establish clearance along the swing.

The focused run on `bcfa66d6a6` also found a 9.0 mm upper-arm intrusion at 1.650 s on the average female driver. The grip had already begun. Starting the arm check at seat landing for a lumbar trial omitted that interval. The isolated steering control itself folded the forearm 4.3 mm into the spine before reaching its obstacle. Its raised shoulder now provides a separate clearance control.

Keep the solved seat and foot trajectory. On a failed steering fit, try extension, internal rotation, flexion and external rotation at one quarter, half and all of the remaining range. Project each trial into the body's range and skip duplicate endpoints. Blend the change from seat landing to swing completion. If a trial exposes an obstruction before or at landing, make the change over the approach and retain it through the swing. Recompute the opening duck for each trial. Report the movement, timing and refusal of each failed candidate when none succeeds. This finite search can miss coupled solutions.

Check the same fixed wrist frame at first support, the intervening support keys and the final handoff. Replay each proposed swivel through the displayed seeded fit. Keep the feasible branch nearest the original arm in joint coordinates. Carry the departure arm to the first grip with minimum-jerk timing, using the moving trunk and legs at each clearance key. Between held keys, split a failing interval at the failed grid reading and recheck both adjacent spans. The grid does not certify intervening times.

MoveIt2 `5399d2990c18`, `moveit_core/robot_state/src/cartesian_interpolator.cpp`, checks interpolated forward kinematics against the requested frame in `validateAndImproveInterval`. OMPL `8aac764d8497`, `src/ompl/base/src/DiscreteMotionValidator.cpp`, checks the arrival and the interior on a finite subdivision. Here the door grid bounds refinement, and the first instant needs its own admission because the reaching hand is free to change its arrival swivel.

Drake `a09e1934c7ef`, `multibody/inverse_kinematics/inverse_kinematics.cc`, combines position, orientation and minimum distance constraints. The steering fit uses those three checks with the existing swivel solver. Sharing support samples and the arm setup avoids rebuilding the lower-body path for each trial.

## Rider and rower

The shoulder-to-wrist distance bounds the two links. The handle centre and palm depth determine the wrist socket. See ozz-animation `744eb9d99f60`, `src/animation/runtime/ik_two_bone_job.cc`, where the target is the chain's end joint. Sliding-seat layback depends on the shaft's position relative to the seat. Turning the hand around a fixed shaft must leave that clearance unchanged.

## Ball reception

Measure both palm or pocket approaches to their separate surface targets in the departure frame. Use the longer distance for the shared clock. A moving base can change the departure pose, so allow one timing correction from the admitted departure key. A stationary two-palm interception can try an earlier start using the existing preparation lead if the first trajectory fails. Each attempt retains the scheduled flight, contact, give and trajectory checks. Reuse the same variation draws and report only the selected attempt.

## Batch verification

Run the steering, car entry, rider-hand, catch-clock and court suites. Check the pre-seat grip, the stock and low openings, the projected and reverse reads and the car-trip variants. Check both declaration orders for the reflection and the unreachable pass. Compare the sliding-seat stroke with `rowing:2` and check reverse playback. The steering repair, reflected catch, rowing trajectory and preparation cost await batch verification.

The earlier carried-arm investigation predates the branch-specific recovery in `13b486a6d9` and the root-relative arm approach and release in `5c0926cebd`. Exercise the existing elbow-path and settle regressions plus `kitchen-and-yard` and `lifts-and-carries` before attributing any remaining error to either path.
