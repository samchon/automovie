# Travel and carried contact

## Cases on f796e7be90

The [unit job](https://github.com/samchon/automovie/actions/runs/49408271926/job/152076252136)
reported an upper arm 11.2 mm inside the spine at 3.300 s. The missing car
entry event followed the refusal. The [motion profile](https://github.com/samchon/automovie/actions/runs/49408271605/artifacts/16816383758)
records merge revision `b51e8f891e6d`. Compare its first refusals with the
[website job](https://github.com/samchon/automovie/actions/runs/49408271547/job/152076251173).

| Case | Constraint | Preparation |
| --- | --- | --- |
| Car entry and `car-trip:2` | The wheel contact and the bowed trunk must admit the same arm. | Search the existing contact circles on the final trunk, continue the swivel from the support and check the replayed socket, attitude and collision. Measure seated reach to the wrist for all seat types. |
| `park-a-cart:0,1,3` | The actual right grip exceeds the 10 mm bound. | Center the flat grip socket on a finite handle. Interpolate its position and the wrist rotation, then subtract the rotated socket at playback. A free roll can move the wrist while the socket stays fixed. |
| `wardrobe-change:0,1,3` | The left shoe enters the right thigh by 45.1 mm at 0.182 s. | Include both legs in the crossing height and use the shoe's wrist-relative shape in the lift and forward projections. Reuse that attachment in swept admission. Release removes the shoe from the hand envelope. |
| `kitchen-and-yard:0,1` | A carried left arm loses rotation. Logs do not identify the failing layer. | Inspect both branches of a fade and its final contact fit. Replan a single lost swivel only over adjacent goals on that stage. Preserve other arms and interpolate separate carry and contact seeds. |

## Design and cost

Drake's [rigid transform composition](https://github.com/RobotLocomotion/drake/blob/a09e1934c7efe9350ce61edb978375f6c9386862/math/rigid_transform.h)
explains why a fixed local offset must turn with its parent. The
[ozz-animation two-bone job](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/ik_two_bone_job.cc)
separates endpoint placement and bend selection. Both sources were read
in the local contributions checkout. AutoMovie also needs clearance and
the displayed orientation, so the steering search uses the existing
prescribed-entry solver and rejects a failed replay.

Two-leg bounds are conservative and can require extra lift. A lost swivel
requires new posture reads. Reuse each stage posture by time within that
replan, and retain only the resulting anchors for playback. Encode a shared
rest once and copy its coordinates for the independent endpoint. Collect
point limits in one array. Diagnostics identify the limited point and both
positions, and distinguish concurrent clearance from a proven obstruction.

## Contact at action boundaries

On `38fb3d1e28`, the farewell scene showed a 629 mm pelvis displacement on take 0 and foot displacements of 764 mm and 549 mm on takes 1 and 3. The contact on take 2 failed earlier in arm preparation. The old logs do not identify the first broken stage.

Keep the placed clock of a travel-dependent sequence through settlement, including silent openings. A nearer partner changes the fit inside the existing interval. Extending every track would retain deliberately released contacts. Reuse requires one sequence spanning the action and matching phase names. A pacing retry still measures its own clock.

[ozz-animation at 744eb9d99f60](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/blending_job.cc#L227-L245) combines partial layers per joint. Only a base that owns the root can supply an open entry posture. Otherwise use the composed posture. A hip hinge that refits a leg on the same ankle goal keeps the original support window. A change to the ankle releases it.

The car entry missed its initial steering attitude by 5.98 to 6.12 degrees against a 5 degree limit. [Drake at a09e1934c7ef](https://github.com/RobotLocomotion/drake/blob/a09e1934c7efe9350ce61edb978375f6c9386862/multibody/inverse_kinematics/inverse_kinematics.cc) admits position and orientation separately. If the representative swivels fail, apply both bounds and clearance to seeded replay before reducing the sampled arcs. If the single-axis spine adjustments fail, combine flexion and twist at the same range fractions. Each trial checks the opening, first support and seated handoff. The extra work is confined to unsuccessful fits.

Compare the root track window, leaf, displayed pelvis and both feet immediately before, at and after each join and at transition end. Check the wheel socket and wrist attitude at first support, through seat landing and at the endpoint in both time orders. Recovery and cost on these takes remain unverified.

## Verification left for the batch

Exercise the new pivot, footwear, overlay boundary, steering entry and
point-diagnostic cases, then compare all scene variants and reverse seeks.
Check the actual pickup handoff for `cavalry-charge` and `wardrobe-change:2`
before attributing an initial collision to the destination. Inspect the
reported contact in `left-luggage` and the failing stretch in `workshop`.
The baseline does not prove a feasible solution for each body. No new run,
visual inspection or timing measurement has yet established recovery.
