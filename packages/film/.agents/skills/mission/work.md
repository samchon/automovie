# Limit work across shots

Derive [demand](../../../../../.agents/skills/optimization/work.md#demand) from the declared path, framing, lighting and cues. Evaluate only shots, layers, alternatives, events and intervals that affect the picture, sound or requested checks.

Use the simplest light falloff and room response that reproduce the requested effects.

Read indexed events without reconstructing frames or serializing scenes.

## Preparation lifetime

Use and retain prepared data only within the plan or mix that owns it, even when one request includes several plans or mixes. Share Kinematics readers, staging projections and room responses across shots and chunks within that scope.

After an edit, recompute only affected shots, alternatives, intervals and sound tails. [Check reuse and count the work](../composition/verify.md#reuse).
