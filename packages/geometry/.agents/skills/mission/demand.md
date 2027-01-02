# Choose what to compute

Take stated dimensions as given.

Limit [geometric detail](../../../../../.agents/skills/optimization/work.md#representation) to what views, contacts and queries require.

Require a shape property only when the operation depends on it. Require a closed solid for volume and allow open surfaces for drawing.

For animation, resolve only the requested frames, joint chains and sites. A planted foot needs a support frame. Never integrate volume, mass or moments for a part or assembly to obtain a pose.

[Check which queries run and which measurements change](../verification/edits.md).
