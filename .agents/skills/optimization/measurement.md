# Measure the cost

## Find the cause

Run no benchmark, profile or wall-clock timing on the development host unless the user explicitly orders it.

- Count operations in advance unless deleting work, moving it earlier or using an exact closed form. Always count before adding a store or table or lowering precision.
- Trace calls through helpers to readers, including fast or rarely used paths. Cover startup, single lookups, early returns, failures and undo. Record any gaps.
- Count calls, visits, allocations and distinct inputs at existing boundaries, including inside solvers. Distinguish work used by a reader from unused or discarded work.
- Compare savings with setup, maintenance, fallback and release costs in like units for each access pattern. Count peak live entries, including obsolete entries awaiting removal.
- When memory access limits throughput, compare indirect or strided reads with contiguous reads at equal work. Include rearrangement and bytes moved.

## Instancing and GPU acceleration

Use the dominant cost's share of total work to justify what reduction factor counts as large for this request. A positive net saving alone cannot qualify instancing or GPU acceleration.

Consider these methods only if operation counts prove that removing the dominant cost achieves that factor. Report the ratio of total work before and after, including setup, packing, uploads, synchronization, readback, remaining CPU work and release.

For example, removing 90 of 100 operations but adding 89 operations for transfers leaves 99. Reject that reduction.

Measure peak host and device memory separately. Verify quality and observable results on the target backend.

## Judge the change

Prove each optimization with permanent unit tests of [accuracy](../development/testing/unit.md#expectations) and [work](../development/testing/unit.md#work-count-guards) on the same inputs.

- Build both versions from one commit plus each version's changes alone. Never build from a tree others are changing.
- Compare all changes together against one baseline with the same inputs, workload, settings and checks. Separate each change's costs and savings by stage, including cold preparation, first read, repeated reads and edits.
- Record allocations, peak live bytes and retained bytes separately. Include transient buffers and tables. Heap samples before and after a run cannot establish peak usage.
- Respect the consumer's time and memory limits. Report estimates separately from measured costs. If a change shifts cost downstream, repair that stage and commit both together.
- Keep every proven net saving that meets the requirements, however small or infrequent, even with more code. Reject added work or code without a net benefit.
- Report gains as unproven without a work-count test.
- Claim a speedup or slowdown only when matched runs show a difference beyond run-to-run variation.
- Claim minimal work only with a lower bound proving no sufficient method can do less.
