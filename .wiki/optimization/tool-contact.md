# Tool and hand contact in #5159

## Failure sources

At `f796e7be90`, the [unit run](https://github.com/samchon/automovie/actions/runs/49408271926/job/152076252136),
[gallery run](https://github.com/samchon/automovie/actions/runs/49408271547/job/152076251173)
and [motion artifact](https://github.com/samchon/automovie/actions/runs/49408271605/artifacts/16816383758)
cover different checks. The artifact records `b51e8f891e6d` internally. In particular,
the profile admitted all four screwdriver variants, while the gallery's 10 mm tip
check failed at ready or first contact. Keep both checks.

| Case | Observation | Preparation decision |
| --- | --- | --- |
| Washer | The opening wrist missed the reach limit by 40 mm. Closing then started from the wrong door state. | For a round power handle, try constant local rolls through the entire swing after a reach refusal. The hinge drive retains its coordinate and timing. |
| Mop | The upper wrist missed its attitude by 12.2–13.4 degrees and the lower arm fell 142.3 mm short in unit checks. | Project the shoulder onto the plane normal to the shaft. Turn a newly acquired cylindrical wrist toward that projection while retaining its contact and axial coordinate. Try each holder as the source of the base adjustment and evaluate a shared lean on the adjusted base when permitted. Refit every hand. |
| Kitchen | One arm probe reached 1.36–1.38 m/s. The logs do not isolate the failing phase. | Project the quarter-cycle poses and use the longest elbow, wrist or fingertip travel time to set a minimum period. Apply the speed floor in film seconds. Retain continuous trajectory checks. |
| Driver | A stationary tip alone leaves the shaft direction unconstrained. | Constrain both the tip and handle at trajectory knots for standalone placement. Inspect tip motion across each span, including both joins. |
| Workshop | The gallery exceeded 120 seconds. One variant also entered work with the forearm 13.6 mm inside the pelvis. | Share quarter-cycle solves between timing and playback. The hammer retraces its arc, so both middle-height keys use one elbow solve. The pickup owner handles entry feasibility. |
| Camera | The lead hand could pass while every support candidate failed. Other takes failed on the lead arm. | Preserve the pivot and lens line. After refusal, try fixed rolls of the lead grip and check the displayed lead with its support on each candidate. |
| Instruments | One take had a 48.77 mm piano miss and an independent guitar digit collision. | Refit all simultaneous notes after changing the arm curve. Stop translating the wrist when the worst miss stops decreasing or after three updates. On a multi-digit reach refusal, also try a centered open hand. Check digit clearance at keys and between them. |
| Catch | The gloved hand missed its orientation by 33.93–52.89 degrees. A two-hand reception slipped 42.9–44.2 mm. | Include the longer hand approach in carrier coordinates. Use the displayed pose at reach for paired reception. Carry the wrist-local pocket through entry and rotate about that material point while preserving the flight clock. |

## Design references

- Drake `a09e1934c7efe9350ce61edb978375f6c9386862`,
  `multibody/inverse_kinematics/inverse_kinematics.cc` separates position,
  orientation and minimum-distance constraints. Keep the existing independent
  placement and collision checks on the same prepared candidate.
- ozz-animation `744eb9d99f606eda849acb0b1204f7a3dc20bca1`,
  `src/animation/runtime/ik_two_bone_job.cc` separates a bend pole from twist.
  Keep the material axis explicit when selecting a wrist pose. The existing
  arm planner continues to own the joint and clearance limits.

## Verification still due

The bounded 45-degree roll alternatives can miss narrow feasible intervals.
Rechecking both arms or all notes costs preparation time on rejected paths.
The tool timing estimate uses the nominal cycle on the entry trunk. Varying
amplitude and the displayed carrier can change the true peak. The additional
driver placement path retains the existing standalone eligibility rules.
No new cost or success rate has been measured. The workshop timeout cannot
be attributed to one solver from the aggregate time.

The next full round should run the cylindrical wrist, moving hinge, hammer
solve count, clock and eccentric pocket regressions along with the existing
motion suites. Compare every original gallery variant, including reverse reads,
fixed-grip and already-held cases, camera support clearance, simultaneous
notes, moving catches, and the pickup-to-work join. Confirm the unchanged
physical gates, seeds and action clocks at their public consumers.
