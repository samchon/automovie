---
name: solving
description: Solves poses, fits paths, prepares playback and retargets clips inside the motion compiler's services.
---

# Motion solving

| Task | Read |
| --- | --- |
| Solve a pose, reach, contact or meeting at an event, or report a failure | [Solve decisive poses](poses.md) |
| Fit a curve between poses or certify clearance and contact over an interval | [Fit and verify a path](paths.md) |
| Choose when a target, a joint limit or balance is met | [Pose tolerances](tolerances.md) |

## Prepare playback

Resolve fixed holds once in their support frame. For a live goal moving relative to the root, evaluate only the required chain analytically at the requested time.

Request a simulated response from the physics [simulation service](../../../../physics/.agents/skills/dynamics/simulation.md) with all coupled participants. Specify how playback interpolates recorded states. Check rotating attachments along that interpolation between recorded states.

## Retarget a clip

Refit a clip to the target proportions and joint limits. To infer a planted interval, check both height and speed relative to the support over the entire interval. A sliding contact can stay at the height of its support.
