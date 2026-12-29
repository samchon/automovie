# Measure compilation and playback work

Count solver and simulation starts, pose evaluations, root isolations, coupled group sizes, affected pieces and retained entries. Distinguish a reused answer from a skipped search.

Use [dependencies](../compiler/reads.md) before and after an edit to identify the affected pieces. Count recomputations in each solver, check and report. Require zero rebuilds of unaffected pieces.

Compare results and ordered findings after the edit and its undo with a fresh compilation of each version.

Exercise [prepared reads](../../../../../.agents/skills/development/testing/unit.md#work-count-guards) across cuts and ownership changes. Require zero solves from the first read.
