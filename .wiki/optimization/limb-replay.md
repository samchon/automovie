# Limb replay and contact geometry

At `38fb3d1e28`, gallery sessions `91331`, `50031` and `32814` reported failures when preparing a guard or a reach. The `alternative` finding means a pose scored better than the clamped hinge. It does not identify which joint or clearance test prevented a replay. The runs predate this change.

## Reconstruct the bend on the requested axis

The swivel depends on the target. A projected pose can put its wrist or ankle elsewhere. Pass the requested centre to `readFittedSeed` with the fitted joints and original workspace. Select the hinge branch at that distance and project the upper rotation onto its swivel axis. See [ozz-animation 744eb9d99f60, ComputeStartJoint](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/ik_two_bone_job.cc#L253-L295).

For an offset contact, subtract the rotated local offset from the material anchor before replay. Keep a fixed wrist's requested turn. Check the placed joints, obstruction, endpoint, rotation and socket again. When a free pole misses, bracket the adjoining swivel intervals at the core sweep step and refine an admitted boundary to the core resolution. This bounded correction can miss an isolated narrow interval. It never changes a prescribed bend.

## Guard region

The wrist and the knuckles have separate targets. Read the fist socket on the fitted hand. When the guard misses, pivot the glove about the reached wrist, translate by the socket error or try the reach boundary, keeping both targets within one forearm radius. A candidate with a smaller knuckle error wins. The second arm sees the first arm's actual pose. The bounded candidate set does not prove that an arbitrary guard is infeasible.

## Shin trajectory

For the share `s` from knee to ankle, solve the triangle with lengths `thigh` and `s × shank`. Extend the second edge to the ankle. The contact and authored chamber must lie inside the triangle's reach interval. Generated via points can move to the boundary. Joint projection can reduce the reachable set further.

[Drake a09e1934c7ef, CalcJacobianTranslationalVelocity](https://github.com/RobotLocomotion/drake/blob/a09e1934c7efe9350ce61edb978375f6c9386862/multibody/plant/multibody_plant.h#L5178-L5189) evaluates velocity at a specified material point. Here its velocity is the weighted sum of knee and ankle velocities. Estimate the world knee rate from the adjacent keys and apply the remaining ankle rate through quintic Hermite endpoint tangents. Verify the displayed material point at contact and its displacement across the adjacent capture intervals before publishing the event. This finite difference checks the local average and does not certify every intermediate instant.

## Verification still required

Run the core inverse hinge suite and the motions suites for alternative replay, guard, fold, strike position, strike admission and kicks together after the implementation batch. Check both sides, both reach boundaries, moving knees, fixed and free sockets and the original gallery takes. The changed failure counts, timing and visible results remain unverified.
