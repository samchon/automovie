# Assembly interfaces in the crib and cargo vehicles

[Campaign #5161](https://github.com/samchon/automovie/issues/5161) covers the following repairs in [PR #5159](https://github.com/samchon/automovie/pull/5159). The dimensions below follow from the source at `88b45aadc6`.

## Crib frame

In [#5166](https://github.com/samchon/automovie/issues/5166), a 10 mm radius slat centered 15 mm outside the mattress support missed its edge by 5 mm. Place four lower rails against the deck edges with their tops at the support height. Span the clear opening with upper rails between the inner post faces. The posts move outward by 10 mm per side to clear the mattress corners. The side grip centers stay fixed and their available length ends at the posts.

The slats have flat ends. Their upper ends meet the underside of the round rails along the rail axes. This coarse model represents contact and omits mortises or fasteners. No safety certification follows from these geometric checks.

## Van

In [#5164](https://github.com/samchon/automovie/issues/5164), a 40 mm leaf centered on the body side overlapped the floor and rear flank by 20 mm. The rear hub projects 30 mm beyond that side. A straight upper track gives the leaf another 10 mm of running clearance. Fixed jambs and a sill close the gap to the body while the header fills the strip above the opening. The straight slide cannot pull the leaf inward on closing.

The load surface spans the rear doors' inner face to the bulkhead. In the unit fixture its Z interval is [−2.446, 0.154] m. The floor continues under the rear doors. The raised deck stops at the inner wall plane along the side opening. The 1.301 m aperture starts at the exposed step. Subtract the rise to the deck for clearance farther inside.

For [#5173](https://github.com/samchon/automovie/issues/5173), hinge each rear leaf at its inner face. For a point at distance u toward the seam and depth t toward the exterior, its signed distance from the center plane is h − u cos θ + t sin θ, with half-width h and 0 ≤ u ≤ h. The minimum is zero at closure, positive during opening and h from 90° through 180°. The former exterior pivot reversed the thickness term. Test the former overlap maximum at atan(0.04 / h) as well as the sequential 45° strokes in the gallery.

## Cab layout

In [#5171](https://github.com/samchon/automovie/issues/5171), the Transit partition and Ranger cab wall cut through reclining backrests. The rear upper corner reaches 0.6 sin θ + 0.1 cos θ metres behind its hinge. This increases throughout the 0° to 30° band. Reserve its maximum plus an estimated 10 mm running clearance from the cabin face. Applying the same offset at every requested angle keeps the rest layout independent of the travel setting.

The last row fixes the other seating references through the 963 mm row pitch. All pedals, rests and steering references follow the front seat. The van firewall advances with it. The partition serves as the last door jamb, so only the passenger side of its thickness contributes to boarding space.

## Pickup

In [#5165](https://github.com/samchon/automovie/issues/5165), rotating about the center of the 40 mm panel put 20 mm of its thickness inside the floor at full travel. Move the hinge to the inner bottom edge. Relative to that edge each panel point has y ≥ 0 and z ≤ 0. During the turn about −X its new Z offset is z cos θ − y sin θ ≤ 0 throughout [0°, 90°]. At 90° the inner face lies at the floor height. The side walls still reach the rear exterior, and the front wall shifts forward one panel thickness to preserve clear bed length.

The loading scene places the toolbox halfway from the hinge to the lowered grip along Z. Its support height equals the bed height. Keep the 90° carry heading because the toolbox diagonal can exceed the gate depth. The outer corner travels slightly farther aft before the final pose, so use the full hinge-to-grip radius for the opener's stance.

## Reference and verification

MuJoCo [joint frames](https://github.com/google-deepmind/mujoco/blob/da8449a1/doc/XMLreference.rst#L2507-L2533) and [forward kinematics](https://github.com/google-deepmind/mujoco/blob/da8449a1/src/engine/engine_core_smooth.c#L117-L149) at local revision `da8449a1` give the single-axis slide and fixed-anchor rotation conventions. AutoMovie's `prepareMotionArticulation` uses local X for slides and local Y for hinges. No new solver or dynamics are needed.

Three.js [OBB.intersectsOBB](https://github.com/mrdoob/three.js/blob/7817146e9/examples/jsm/math/OBB.js#L228) tests separating axes for arbitrary boxes. These joins have known separating planes. The tests project the articulated colliders onto those axes with `archetypeExtent`, allowing contact at the closed seam and requiring separation during opening.

[Unit run 49477447984](https://github.com/samchon/automovie/actions/runs/49477447984/job/152312394761) at `b8aba7fb0b` passed all 3,598 archetype tests and all 23 template tests. Other packages failed the job. The [rounded profile](rounded-profile.md) correction came later.

Check [vehicle scene results](https://github.com/samchon/automovie/actions/runs/49477447779/job/152312394579) separately. In takes 0 and 2 of `van-and-pickup`, the [loading checks](../../gallery/src/checks/checkVehicleScenes.ts) sample hand contact and project each load's four base corners through its final orientation. Review the vehicle floor seams and crib connections in captures. Unit tests alone leave these checks open.

## Loading and grip contact

At `7b87dc8c89`, the [loaders](../../gallery/src/scenes/data/SCENES_PLANNED.ts) pick up their bags outside the crouching thigh. The opener stands clear of the full tailgate arc, then steps in to load. The placement solver chooses a resting heading. The existing corner checks still reject overhang. All four takes played locally, but the two grip checks measured a 24.3 mm gap to the van handle axis against a 20 mm limit.

The stock grip socket assumes a 25 mm radius. The van rod has a 10 mm radius. Correcting that difference at the middle knuckle still left just 7.730 mm between the palm and the nearest point on the 120 mm axis. The [regression](../../packages/motions/src/internal/hand-kinematics/prepareHumanHandMovingTarget.test.ts) checks both wrists and the full segment.

At `62b46d1a86`, the drive binds the declared diameter and length. [Fit the axis](../../packages/motions/src/internal/hand-kinematics/fitHumanHandleAxis.ts) once in the wrist frame. The skin support plane bounds the outward search for tangency. The wrist used for reach and the displayed target share that offset. [MoveIt AttachedBody::computeTransform](https://github.com/moveit/moveit2/blob/5399d2990c1836fbb4ec9b77d08b9d6cb10b3a4b/moveit_core/robot_state/src/attached_body.cpp#L105-L112) likewise keeps each shape's attachment local while its parent moves. The contact solve here uses the project's own signed segment distance.

All four local takes passed the gallery reader. A separate check included both stroke endpoints and eleven evenly spaced interior samples alongside the four published fractions. Across both body sets, all 102 readings passed. Peak palm distances were 12.265 mm and 12.262 mm for the rear doors and 22.093 mm for the tailgate, rounded up. These samples leave motion between readings and the rendered appearance unverified.
