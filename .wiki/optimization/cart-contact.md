# Grip checks during carrier travel

The [website job](https://github.com/samchon/automovie/actions/runs/49431912191/job/152158947944) on `70e51b568f` reported an off-axis right grip in `park-a-cart` takes 0, 1 and 3. The [gallery check](../../gallery/src/checks/checkVehicleScenes.ts) used a 10 mm radial allowance. The old message omitted the failing time and distance. The [profile](https://github.com/samchon/automovie/actions/runs/49431912258) completed those takes without checking the displayed sockets.

## Which times to check

The carrier command fits the hands at each authored carrier pose. A straight push has only departure and arrival poses. The [walking base](../../packages/motions/src/internal/walk-step-schedule/prepare-human-walk/root.ts) also shifts toward the planted foot at mid-swing. A legal wrist at both ends can hit a joint limit as the shoulder moves between them. The earlier log does not identify the joint responsible.

In the gallery round on `38fb3d1e28`, take 0 missed the right handle by 21.79 mm at 0.88545593 s. Takes 1 through 3 passed. The trace lacks the pre-transition wrist frame, so the contribution of each stage remains unknown.

Share the carrier frame and lower posture between both hands at each support change, root turn and interval midpoint. Include the position keys that lower the root for ankle clearance. Preserve the earlier midpoints too. A shoulder can leave reach between two gait events. Check the displayed socket after applying joint limits. For a round handle, project along its rotating axis and clamp to the slide allowed by the hand breadth.

## Bounded correction

Keep the original track when all observations pass. Fit interior misses as pass keys, preserving the original stops. [MoveIt 2 at 5399d2990c18](https://github.com/moveit/moveit2/blob/5399d2990c1836fbb4ec9b77d08b9d6cb10b3a4b/moveit_core/robot_state/src/cartesian_interpolator.cpp#L63-L108) checks the transformed link offset on both sides of an inserted key. Here one refit per wrist policy bounds preparation. Check the original observations and both adjacent midpoints after that refit. Reject any remaining miss. Sampled checks cannot certify the continuous interval.

A hand can grip an externally driven prop without carrying it. During a transition, take the incoming wrist, elbow and socket offset before inertialization and refit the contact on the displaced trunk. The grip ends at release. A layer driving that hand or an existing plant takes precedence. Compare the prepared socket, own pose, leaf, displayed pose and final bones in the same handle frame at the failed second and its neighbors.

Recheck all four cart takes, the longer workshop push and the turning carrier with a set and release. Compare both hands in the moving handle frame in forward and reverse time. Retain the gallery's original fractions, radial limit and material band. Recovery, preparation cost and rendered contact remain unverified.
