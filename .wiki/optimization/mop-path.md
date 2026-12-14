# Two hands on a standing mop

The [motion profile](https://github.com/samchon/automovie/actions/runs/49350451597)
on `546d5aa0c1` rejected `scene:mop-the-floor:0` through `:3` in artifact
`16789362985`, rows 124–127. All four reported a discontinuity at
`path[0].pose`. The body swap also put the left hand outside the upper
grip's admissible region. The report records the refusals but does not
measure the individual wrist displacements.

The scene placed a standing pad 0.41 m ahead of the resident. Two successive
zero-lift pickups independently fitted the carrying hand and the steadying
hand. A zero lift sets vertical travel to zero. It does not constrain the
carried prop's six world coordinates through both body adjustments. The
next action required the original placement and both original sites.

## Reference

In MoveIt 2 [attached_body.cpp](https://github.com/moveit/moveit2/blob/5399d2990c1836fbb4ec9b77d08b9d6cb10b3a4b/moveit_core/robot_state/src/attached_body.cpp)
the link transform places the attached body, which in turn places each
shape by a fixed local offset. The [Cartesian interpolator](https://github.com/moveit/moveit2/blob/5399d2990c1836fbb4ec9b77d08b9d6cb10b3a4b/moveit_core/robot_state/src/cartesian_interpolator.cpp)
derives the starting pose from the displayed link and its offset. For a
floor tool, the pad determines the rigid course and both wrists follow
their respective shaft offsets. The first key must agree with the displayed
pad before either hand can move it.

## Implementation and tradeoffs

`mop.approachSeconds` opts into `Custody.share` with `approach: "together"`.
The gallery gives both wrists 0.8 s to approach the same parked tool.
The hands open during the reach and close together at the first path key.
Only then do the two claims and one prop track begin. The pad still moves
0.25 m in 1 s and returns over 0.8 s. The fixed wrist-to-site contact can
turn around a round handle as its symmetry allows. Existing held passes
continue to require their original site and pose checks.

This replaces the staggered pickups with simultaneous contact. It adds one
entry wrist key per hand and a preshape key per digit in preparation. The
reach and the held course share the fitted closing key. Sampling uses the
existing prepared limb and joint curves. A reach failure can recruit one
common lean or lowering, with both grips checked again on the resulting
posture. An independently driven prop remains ineligible.

## Verification still required

The unit case uses the mop archetype on average female and tall male bodies
and checks the contact clock, track boundaries, continued custody and
refusals. It has not run. Recheck all four profile takes, especially the
body swap, and inspect finger clearance, pad contact during the tilt and
the transition to standing in the batch verification round. No timing or
visual results are available for this change.
