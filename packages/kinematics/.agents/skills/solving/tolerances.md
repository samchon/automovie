# Pose tolerances

Use the tolerance that the staging states. Where it states none, use these accuracies for every rig. The solver, the verdict and the tests read the same value, and an error within it starts no further work.

| Quantity | Value | Applies to | Source |
| --- | --- | --- | --- |
| Single-chain target reached | 0.0001 m | The end of a chain solved by itself | Adopted value |
| Shared target reached | 0.001 m | A target that joints outside the chain also serve | Adopted value |
| Joint limit | 0.001 rad | An angle past its range | Adopted value |

A slide past its range takes the staging's tolerance of a distance, and an instant its tolerance of time. Accept a speed or acceleration above its limit if keeping the limit would lengthen the movement by no more than the tolerance of time.

When a target lies beyond a chain's reach, extend the chain toward it and move the free joints outside the chain that help. Play the nearest pose and report the remaining distance.

## Hold balance

For a static hold, keep the center of mass over the support. For a moving body, keep the center of pressure over the support. Limit the capture point only where the motion ends or rests, because it can leave the first support before the second carries load.

On a violation, move the root, the instant a support is released or the next support, and report what remains. Add no margin in metres, because one measured on a single body holds for no other size.
