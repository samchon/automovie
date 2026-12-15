# Paired contact preparation

## Baseline and scope

PR #5159 at `f796e7be90` failed the [motion unit job](https://github.com/samchon/automovie/actions/runs/49408271926/job/152076252136)
and the [gallery job](https://github.com/samchon/automovie/actions/runs/49408271547/job/152076251173).
The [motion profile](https://github.com/samchon/automovie/actions/runs/49408271605/artifacts/16816383758)
records `b51e8f891e6d` internally. It identifies refused preparations. Only the
gallery also checks the displayed pairs throughout Farewell.

## Contact clocks and motion

- Supporting walk reached a frozen target after the helpers had walked 3.28 m.
  The two misses were 3.357 m and 3.374 m. Finish the approach clock at the
  shared first step. The material link reads the actual arrival arms and
  follows the moving wrist and waist for the rest of the gait.
- A single bare hand approaching a partner now uses the same live surface
  clock as its stroke and release. A delayed approach can jump when the
  stroke starts. Keep a contact key at the end of a dwell. Let a resting
  palm turn in the tangent plane about its own surface normal. Give an upper
  arm squeeze a normal approach and retreat. For lateral strikes let the
  arm solver rank elbow poses by strain while retaining the hand constraint.
  An authored stage miss keeps its offset.
- During the waist lift, a goal present only at the held end used to apply
  throughout the rise. The converse affected release. Resolve the displayed
  wrist, orientation and elbow at each endpoint once. Interpolate these in
  the root frame along the existing settle curve. Compose the whole-body
  turn before taking the short arc between headings. This keeps the hands
  with the airborne body and leaves the held interval to the live bearer.
  The 1.8685 m miss at 0.517 s and simultaneous 0.1 mm overlap need separate
  checks. Their relative contributions remain unknown.

## Two elbows and one clasp

The pin missed orientation by 20.8 degrees in the unit job with negligible
position error. The gallery reported 19.4 degrees and a different build
failed at setup. Search a common palm plane across the table, on its
diagonal and side-on, always using opposed normals. Add the bisector of
the shoulder and reflected elbow rays on each forearm circle. The seat
axis still determines the direction of trunk pitch. Both arms must pass
the existing finite pad, material, position and attitude checks before
the shared poses and elbow axis reach playback.

The additional planes and rays can make an infeasible fit more expensive.
Prepare each player's material and skeleton readers once across planes.
Reuse shoulder points at identical pitch during preparation and retain the
resolved elbow and hand from each admitted trial for turn checks. The search
is bounded and can still miss a feasible configuration between planes.

## Staging

Farewell showed an early chest overlap of 22.285 mm on the other build and
later leg overlaps of up to 66.4 mm during Uli's approach. Give the kiss
30 mm more room, retain 1.21 m separation for the hand meetings, and move
Uli back 80 mm relative to Val along her heading. In Victory Lap with a
low five, lower the third athlete's right hand from behind the head to
the hip before the shoulder press. The other Victory Lap includes a walk
between those actions.

## References and verification

Local sources under `D:/github/contributions` informed the separation of
constraints. [Drake](https://github.com/RobotLocomotion/drake/blob/a09e1934c7efe9350ce61edb978375f6c9386862/multibody/inverse_kinematics/inverse_kinematics.cc)
exposes separate position and orientation requirements. The
[ozz two-bone solver](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/ik_two_bone_job.cc)
separates pole selection and twist. AutoMovie must also check the displayed
contact, joint limits and material support.

The batch still needs CI. Cover replay in both directions, both helper
casts, a moving shoulder, both sway extrema, the pin, rising and releasing
across the yaw seam, and the existing impossible cases. Recheck all gallery
variants of lifts and carries, arm wrestling, stage slaps, shoulder greetings,
partner dance, scuffle, chokehold, both Victory Laps and Farewell. Verify
toe planting, partner clearance and shoulder contact independently. No
timing improvement, feasible fit or visual outcome has been verified.
