# Pose tolerances

Use these accuracies for every rig.

| Quantity | Value | Applies to | Source |
| --- | --- | --- | --- |
| Single-chain target reached | 0.0001 m, at most 12 iterations | The end of a chain solved by itself | Adopted value |
| Shared target reached | 0.001 m, at most 30 iterations | A target that joints outside the chain also serve | Adopted value |
| Joint limit | 0.001 rad | An angle past its range | Adopted value |

## Accept the best pose

When a target lies beyond a chain's reach, extend the chain toward it. Refuse only when the remaining distance exceeds the consumer's tolerance after the joints outside the chain that are free to help have moved within their ranges.

## Hold balance

The capture point of a body moving from one support to the next can leave the first support before the second carries load. Limit it only where the motion ends or rests, never at each instant.

- For a static hold, keep the center of mass over the support.
- For a moving body, keep the center of pressure over the support across the planned motion.
- On a violation, move the root, the instant a support is released or the next support before refusing.

These margins depend on the size of the body:

| Quantity | Value | Applies to | Source |
| --- | --- | --- | --- |
| Planned balance | 0.01 m inside the edge of the support | The planned center of pressure of a moving body | IHMC `CoPTrajectoryParameters` |
| Balance failure | 0.15 m from the supports, the next one included, and 0.15 m from the planned capture point | The capture point of a moving body | IHMC `WalkingFailureDetectionControlModule` |

They hold for a body of the size of the source's Zulu robot, whose legs measure 0.837 m from hip to ankle. No relation to another size is established, so treat the margins of any other body as missing [evidence](../../../../../.agents/skills/development/foreign-source.md#evidence).
