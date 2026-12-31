# Choose how to compile motion

Trace [staging demand](../compiler/reads.md) before choosing a method. Never simulate forces, balance or momentum to reproduce a prescribed path, cycle or base motion. Pass that motion as a known input when [Physics simulates](../../../../physics/.agents/skills/mission/solvers.md#choose-the-response) a coupled response.

For unmet constraints, [solve poses](../solving/poses.md) only at the affected instants. Vary only the root coordinates, joint coordinates and times the declaration leaves free. Stop at the [effective tolerance](../solving/tolerances.md).

For a proven conflict, return the nearest feasible motion with findings. Keep the original tolerances. Report an inconclusive search as undecided.

Prepare curves and indexes before playback. [Verify edits and time queries](../verification/work.md) through compiled readers.
