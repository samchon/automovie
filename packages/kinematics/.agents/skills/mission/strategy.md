# Choose how to compile motion

Trace [staging demand](../compiler/reads.md) from the visible target, cue and held interval. Compile every action into sampled motion using authored curves and [attachments](../solving/balance.md). Never infer a writer from a referenced target.

Exclude gravity, mass, volume, automatic contact, equilibrium, impulse and ballistic calculations before preparing inputs. Never run a simulator as a fallback. Report an unsupported target with the best available pose.

For unmet constraints, [solve poses](../solving/poses.md) only at the affected instants. Vary only the root coordinates, joint coordinates and times the declaration leaves free. Stop at the [effective tolerance](../solving/tolerances.md).

For a proven conflict, return the nearest feasible motion with findings. Keep the original tolerances. Report an inconclusive search as undecided.

Prepare curves and indexes before playback. [Verify edits and time queries](../verification/work.md) through compiled readers.
