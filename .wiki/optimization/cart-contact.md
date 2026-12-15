# Grip checks during carrier travel

The [website job](https://github.com/samchon/automovie/actions/runs/49431912191/job/152158947944) on `70e51b568f` reported an off-axis right grip in `park-a-cart` takes 0, 1 and 3. The [gallery check](../../gallery/src/checks/checkVehicleScenes.ts) used a 10 mm radial allowance. The old message omitted the failing time and distance. The [profile](https://github.com/samchon/automovie/actions/runs/49431912258) completed those takes without checking the displayed sockets.

## Which times to check

The carrier command fits the hands at each authored carrier pose. A straight push has only departure and arrival poses. The [walking base](../../packages/motions/src/internal/walk-step-schedule/prepare-human-walk/root.ts) also shifts toward the planted foot at mid-swing. A legal wrist at both ends can hit a joint limit as the shoulder moves between them. The earlier log does not identify the joint responsible.

Share the carrier frame and lower posture between both hands at each support change, root turn key and interval midpoint. Use the gait events and the original root rotation clock, since the lowered root position curve also contains numerical refinement knots. Check the displayed socket against the material site after applying joint limits. For a round handle, project along its rotating axis and clamp to the slide allowed by the hand breadth. [MoveIt 2 at 5399d2990c18](https://github.com/moveit/moveit2/blob/5399d2990c1836fbb4ec9b77d08b9d6cb10b3a4b/moveit_core/robot_state/src/attached_body.cpp#L105-L112) composes each fixed local offset with its current parent frame. [ozz-animation at 744eb9d99f60](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/ik_two_bone_job.cc#L336-L363) distinguishes a completed two-bone solve from a reached target. The displayed grip also depends on the wrist orientation and socket offset.

## Bounded correction

Keep the original track when all observations pass. For a miss between authored keys, fit the failed instants as pass keys, preserve the original stop keys and check the new track against the entire observation set. A cylinder can also use the fixed wrist from closure. Keep the carrier path, support schedule, grip tolerances and playback reader unchanged. Sampled checks cannot certify the continuous interval.

Recheck all four cart takes, the longer workshop push and the turning carrier with a set and release. Compare both hands in the moving handle frame in forward and reverse time. Retain the gallery's original fractions, radial limit and material band. Recovery, preparation cost and rendered contact remain unverified.
