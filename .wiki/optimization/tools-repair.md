# Shared grips, tool strokes and held cameras

The [unit run](https://github.com/samchon/automovie/actions/runs/49431912189/job/152158948017)
on `70e51b568f` refused the mop at 0.8 s with 12.2° of wrist error.
The [profile](https://github.com/samchon/automovie/actions/runs/49431912258/artifacts/16828994555)
recorded a 24.2° handle error in heavy push, 120.1–125.1 mm of driver
socket error and three stir elbow speed violations of 1.40–1.51 m/s.
Two snapshot variants exhausted the 120 s preparation budget. The other
two missed the lens target by 121.8 and 151.8 mm.

## Shared handles

The mop uses `Custody.share`. A lean selected for a nearby wrist can
make the opposite hand turn away from the bar. When the allowed lean
and lowering options fail, `prepareSharedShaft` tries both sides of each
new round power grip. It rotates the affordance frame about local X,
keeps the shaft geometry fixed and closes each changed hand again.
Previously held hands and explicit freedom declarations keep their
original binding.

Each candidate has one planted crouch and inclination for both arms.
The shoulder distance bound includes both arm segments, the wrist
offset, permitted slide and site tolerance. The fitter keeps a hand
result for the same binding and base only. Every accepted pair passes
the original grip checks. The depth and angle grid can miss a narrow
feasible interval and adds work to failed searches.

Heavy push retains the wrist chosen by closure and checks the grip
pivot on the handle. If free cylinder fitting loses the handle, the
second fit locks the wrist to that closure throughout the push.
For articulated round handles, `prepareOperatePlan` already tries
45° increments with a single roll throughout each swing.

## Work and transport

Drake at `a09e1934c7ef` evaluates a local point in a reference frame in
`multibody/inverse_kinematics/position_constraint.cc`. Apply the same
wrist transform to the grip socket and tip. For socket offset g,
socket-to-tip offset f, orientation Q and tip target A, the wrist is
A − Q(g + f). Its socket is A − Qf. The driver screens starting rolls
at both extremes and the middle, keeps the stroke orientation as a
constraint and permits trajectory repair for a missed socket. A
finite strain at those three poses alone cannot certify the stroke.

Stir and driver work start and end at zero phase speed. Cubic
half-cycles preserve contact cues and match the intervening uniform
rate. Their peak rate is 4/3 of the uniform rate. Timing also uses
quarter samples of the projected minimum-jerk approach. The outgoing
estimate assumes a stationary base. Continuous speed and working-face
checks remain responsible for the final placed motion.

## Camera work

The ozz-animation two-bone solver at `744eb9d99f60` uses actual segment
lengths in `src/animation/runtime/ik_two_bone_job.cc` (`SoftenTarget`).
The support hand uses their sum plus palm offset and permitted gap as
a hard outer bound. A pinned roll skips the duplicate tentative solve
and retains the definitive solve. Distinct camera rolls still receive
their own trajectory checks.

## Verification

The batch needs both mop body types, the moving push handles, the
driver socket and tip across all four variants, stir elbow speeds at
entry and exit, and snapshot preparation and lens placement. Check
finger closure, planted feet, custody transitions and reverse sampling
on accepted paths. The new phase and pinned-axis unit cases have yet
to run. The earlier CI data establishes neither recovery nor a speedup.
