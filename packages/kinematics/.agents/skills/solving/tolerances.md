# Pose tolerances

Use the tolerance that the staging states. Where it states none, use these accuracies for every rig. The solver, the verdict and the tests read the same value, and an error within it starts no further work.

| Quantity | Value | Applies to | Source |
| --- | --- | --- | --- |
| Single-chain target reached | 0.0001 m, at most 12 iterations | The end of a chain solved by itself | Adopted value |
| Shared target reached | 0.001 m, at most 30 iterations | A target that joints outside the chain also serve | Adopted value |
| Joint limit | 0.001 rad | An angle past its range | Adopted value |

A slide past its range takes the staging's tolerance of a distance, and an instant its tolerance of time. A speed or acceleration counts as within its limit while keeping it would take no more than that time longer.

## Accept the best pose

When a target lies beyond a chain's reach, extend the chain toward it and move the joints outside the chain that are free to help within their ranges. Play the nearest pose. When the remaining distance exceeds the tolerance, report it in a finding.

## Hold balance

The capture point of a body moving from one support to the next can leave the first support before the second carries load. Limit it only where the motion ends or rests, never at each instant.

- For a static hold, keep the center of mass over the support.
- For a moving body, keep the center of pressure over the support across the planned motion.
- On a violation, move the root, the instant a support is released or the next support. Report what then remains in a finding.

These margins depend on the size of the body:

| Quantity | Value | Applies to | Source |
| --- | --- | --- | --- |
| Planned balance | 0.01 m inside the edge of the support | The planned center of pressure of a moving body | IHMC `CoPTrajectoryParameters` |
| Balance failure | 0.15 m from the supports, the next one included, and 0.15 m from the planned capture point | The capture point of a moving body | IHMC `WalkingFailureDetectionControlModule` |

They hold for a body of the size of the source's Zulu robot, whose legs measure 0.837 m from hip to ankle. No relation to another size is established, so treat the margins of any other body as missing [evidence](../../../../../.agents/skills/development/foreign-source.md#evidence).
