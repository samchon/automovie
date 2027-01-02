# Measure compilation and playback work

Require zero simulation starts and zero weighing on every animation path. Count pose solves, pose evaluations, root isolations, coupled group sizes, affected pieces and retained entries. Distinguish a reused answer from a skipped search.

For each required path, count one build during preparation if the path is new or invalidated and zero if Compiler [retains a valid result](../../../../../.agents/skills/optimization/reuse.md#change-an-input).

Use [dependencies](../compiler/reads.md) before and after an edit to identify the affected pieces. Count recomputations in each solver, check and report. Require zero rebuilds of unaffected pieces.

Move a contact boundary that changes another body's phase intervals. Then test an unrelated instant insertion that leaves those intervals and all other inputs unchanged. Require reuse in the second case.

Compare all results and ordered findings after each edit and its undo with a fresh compilation of each version. Check positions, rates and events on both sides of every affected cut.

Exercise [prepared reads](../../../../../.agents/skills/development/testing/unit.md#work-count-guards) across cuts and ownership changes. For both new and retained paths, require zero preparations, rebuilds and solves from the first read.
