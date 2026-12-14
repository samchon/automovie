# Resting a palm on a partner

## Which contacts failed?

The [combined profile](https://github.com/samchon/automovie/actions/runs/49350451597)
for PR head `546d5aa0c1` recorded 13 refusals in 16 takes across four
scenes. Artifact `16789362985` identifies the profiled merge as
`83fbbb1132`. The later grip change `53f21e7085` touches the carry goal
in `touch-placement/prepareTouchGoal.ts`. The social actions here use
`touch-contact/prepare-human-touch-action/act.ts` and the kept reach.

| Scene | Refused takes | First finding |
| --- | --- | --- |
| shoulder-greeting | 0, 1, 3 | Fingers crossed the chest by 100.2 to 100.7 mm. |
| shoulder-greeting | 2 | Palm missed the site along the surface by 79 mm. |
| victory-lap-low-five | 0–3 | Thumb crossed the upper arm by 32.8 to 43.3 mm. |
| carried-off | 1, 3 | The displayed arm overlapped the partner by 17.1 and 12.7 mm. |
| farewell | 0, 1 | The trajectory required at least 5.247 and 5.736 s respectively. Both also reported overlap. |
| farewell | 3 | The displayed arm overlapped the partner by 13.6 mm. |

## Which frame controls the hand?

The original touch planner selected a performer-relative finger direction
for lifted shoulder strokes and upper-arm squeezes. A stationary hold or
press inherited the partner's tangent. A facing partner can reverse that
tangent. The wrist then lies on the far side of the same palm centre.
Those stationary goals also lacked the intermediate clearance keys of
the lifted stroke.

The partner supplies the point and normal. Project the reaching body's
forward axis onto the tangent plane to orient the fingers. Keep the
contact on the live region without endpoint scatter. Use the existing
reach setback and retreat for the two clearance keys. Both sit half a
hand length along the outward normal, using the same provisional clearance
as a shoulder pat. If the direct distance is `d` and clearance is `h`,
the triangle inequality bounds a journey via that key by `d + 2h` for a
stationary site. Use that distance to budget aimed transport. The planner
still checks the actual moving geometry and joint speeds.

## Upstream references

- `D:/github/contributions/moveit2` at `5399d2990c18`,
  `moveit_core/robot_state/src/cartesian_interpolator.cpp`,
  `CartesianInterpolator::computeCartesianPath` rotates a local translation
  into world space. The touch frame supplies the local outward axis here.
  AutoMovie retains its own motion clock and swept-arm checks.
- `D:/github/contributions/ozz-animation` at `744eb9d99f60`,
  `src/animation/runtime/ik_two_bone_job.cc` separates the target and
  bend guide. Its target softening can move an endpoint. A material
  contact needs the original site, so the change retains the arm solver's
  reach refusal and uses the extra keys only outside the dwell.

## Pending verification

The isolated touch regressions use a facing shoulder, a side-on shoulder
and an upper arm. They compare the displayed palm centre with the partner
site at arrival, mid-hold and release. The full batch must check all 16
takes with their original partners, offsets, gestures and seeds, including
the three previously completed takes. The effect on preparation cost,
clearance and duration is unmeasured.
