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

## Pending batch verification

Read all four takes of each affected scene, including stage-slap. Compare all preparation findings, the displayed partner check, the supported walk at both endpoints and interior keys, and the elapsed preparation and sampling costs. The new tests and implementation have not yet run. The old 1.9466 m error on the borne role at 0.517 s may also reflect an upstream bearer failure. Check the carrier before attributing it to a frame conversion.
