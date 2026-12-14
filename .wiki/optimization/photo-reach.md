# Photograph reach and camera roll

## Observations

[Motion profile 49350451597](https://github.com/samchon/automovie/actions/runs/49350451597) ran on PR head `546d5aa0c1`. Artifact `16789362985` identifies the merged revision as `83fbbb1132`. The first error in all eight takes was the photograph target during preparation.

| Scene | Takes | First task error in mm | Reported obstruction in mm |
| --- | --- | --- | --- |
| tourists | 0, 1, 3 | 84.6 | Hand 0.6 inside its site |
| tourists | 2 | 89.4 | Hand 0.7 inside its site |
| snapshot | 0, 1, 3 | 40.7, 40.3, 40.2 | Head and right hand overlap by 32.1 |
| snapshot | 2 | 59.7 | Head and right hand overlap by 19.4 |

The two scenes share a screen pivot at the nose bridge and aim the lens at a world target. The tourists camera starts on the chest. The snapshot camera starts on a surface. Snapshot's missing cue anchors follow the refused photographs. Check the walk timing in take 2 separately after the anchors resolve.

## Geometric constraint

The grip-to-screen direction lies across the body in the fitted use. A shortest turn from the current sight to the target can move the grip out of that plane, even when another roll would preserve its bearing. The pivot and ray constrain two directions of rotation. The remaining freedom is rotation about the pivot-to-target line.

Commit `53f21e7085` exposed this roll to the arm planner after the failed run. It kept the shortest turn as the preferred pose. The arm reference and transport timing use the preferred pose before searching alternative rolls.

Use the grip socket as a roll guide. The grip socket moves on a circle when the screen stays at the pivot and the lens stays aimed. The closest point on that circle to the original fitted socket has the same projected bearing. Map the local sight and projected grip direction to the target and projected fitted direction. An axial socket or guide leaves the roll undefined, so retain the shortest turn there. The planner still searches around this preferred pose and applies the same joint, clearance and two-point limits.

The reference is [ozz-animation IKAimJob::Run](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/ik_aim_job.cc#L50-L172), inspected at `D:/github/contributions/ozz-animation/src/animation/runtime/ik_aim_job.cc`. Its offset ray determines the sight vector and its pole determines roll. AutoMovie uses the fitted grasp as the pole and its existing frame projection and quaternion basis operations.

## Verification still required

The new unit cases cover an oblique sight with either grip side, degenerate bearings, a reversed lens, an offset ray, both material points and invalid subjects. They have not run. The next campaign round must compare the original eight compositions, both camera contacts, target alignment, clearance, cue timing and preparation cost. Neither the preferred pose nor the alternative search has been verified against these takes yet.
