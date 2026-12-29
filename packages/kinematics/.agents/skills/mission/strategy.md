# Choose how to compile motion

Trace [staging demand](../compiler/reads.md) before choosing a method. Never simulate forces, balance or momentum to reproduce a prescribed path, cycle or base motion.

For unmet constraints, [solve poses](../solving/poses.md) only at the affected instants and only over free joints and times. Stop at the [effective tolerance](../solving/tolerances.md).

For a proven conflict, return the nearest feasible motion with findings. Keep the original tolerances. Report an inconclusive search as undecided.

Prepare curves and indexes before playback. [Verify edits and time queries](../verification/work.md) through compiled readers.
