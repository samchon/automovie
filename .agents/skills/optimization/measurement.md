# Measure the cost

## Find the cause

Run no benchmark, profile or wall-clock timing on the development host unless the user explicitly orders it, including for harnesses and individual stages. Never infer permission to time an optimization or test from permission to run it.

During [research](../development/workflow.md#research), derive counts from source and existing evidence. Collect new counts, measurements and authorized profiles in the [verification round](../development/workflow.md#rounds), after implementation, consumer migration and test authoring.

- Count operations in advance unless deleting work, moving it earlier or using an exact closed form. Always count before adding a store or table or lowering precision.
- Begin with a cold request through an existing caller. Separate setup, first compilation, preparation, sampling and explicit checks. Compare omitted work with its observably necessary counterpart. Treat a suspected bottleneck as a hypothesis until measured.
- Trace calls through helpers to readers, including fast or rarely used paths. Cover startup, single lookups, early returns, failures and undo. Record any gaps.
- Count calls, visits, allocations and distinct inputs at existing boundaries, including inside solvers. Distinguish work used by a reader from unused or discarded work.
- Compare savings with setup, maintenance, fallback and release costs in like units for each access pattern. Count peak live entries, including obsolete entries awaiting removal.
- When memory access limits throughput, compare indirect or strided reads with contiguous reads at equal work. Include rearrangement and bytes moved.

## Instancing and GPU acceleration

Use the dominant cost's share of total work to justify what reduction factor counts as large for this request. Never choose instancing or GPU acceleration on a positive net saving alone.

Consider these methods only if operation counts prove that removing the dominant cost can achieve that factor. Divide total work before the change by total work after it, including setup, packing, uploads, synchronization, readback, remaining CPU work and release. Report the ratio and reject the method if it falls below the required factor.

Measure peak host and device memory separately. Verify quality and observable results on the target backend.

## Judge the change

Prove each optimization with permanent unit tests of [accuracy](../development/testing/unit.md#expectations) and [work](../development/testing/unit.md#work-count-guards) on the same inputs; report gains without a work-count test as unproven.

- Compare versions under judging on HEAD in `development/testing/running.md`, never building from a tree others are changing.
- Compare all changes together against one baseline with the same inputs, workload, settings and checks. Separate each change's costs and savings by stage, including cold preparation, first read, repeated reads and edits.
- Record allocations, peak live bytes and retained bytes separately. Include transient buffers and tables. Never infer peak usage from heap samples before and after a run.
- Respect the consumer's time and memory limits. Report estimates separately from measured costs. If a change shifts cost downstream, repair that stage in the same change.
- Keep every proven net saving that meets the requirements, however small or infrequent, even with more code. Reject added work or code without a net benefit.
- When timing or profiling is explicitly ordered, claim a speedup or slowdown only when matched runs show a difference beyond run-to-run variation, use profiles to explain cost and compare elapsed times from runs without instrumentation.
- Claim minimal work only with a lower bound proving no sufficient method can do less.
