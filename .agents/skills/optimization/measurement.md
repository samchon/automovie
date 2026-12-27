# Measure the cost

## Find the cause

Before choosing a method, profile a real request with CPU samples and operation counters. You may skip this initial profile when removing work, moving it earlier or using a closed form. Always measure before adding a store or table or lowering precision. [Judge every change](#judge-the-change).

- Count calls and distinct inputs, including inside solvers. Trace results to their readers and count used and unused results separately. Measure each operation's own time apart from time in its callees.
- Where memory access limits throughput, compare indirect or strided reads with contiguous reads at equal work. Include the cost of rearranging the data and the bytes moved.

## Instancing and GPU acceleration

Consider instancing or GPU acceleration only when a profile shows that removing the bottleneck could cut total request time by a large factor. Include setup, packing, uploads, synchronization, readback, work still required on the CPU and release. Measure peak host and device memory separately. Verify quality and observable results on the target backend.

## Judge the change

A result above its consumer's time or memory budget fails, even if it is correct.

- Combine all reasonable changes in scope in one controlled experiment. Time the batch as a whole. For each change, count the work it adds and saves on the same input.
- Time the request through delivery. Separate waiting from execution and count overlapping intervals only once. Measure cold preparation, first read, repeated reads and edits separately where they occur. Record allocations, peak live bytes and retained bytes. Heap samples before and after a run cannot establish its peak. When a change shifts cost to a later stage, repair that stage too and commit both together.
- After a skip, a store, a data-structure change or a stage move, require exact parity, including `Object.is` bit identity for floating-point values where the algebra is unchanged. Judge a new method by the limits and quality checks, not by the old output.
- For every optimization, [guard the saving](#guard-the-saving) as well as measuring it. Never raise a timeout or weaken a tolerance or quality gate to pass a slow or drifting calculation.
- Build both versions from one commit plus only the files each version changes, never from a working tree that others change.
- Compare counts and elapsed times on the same machine, inputs, workload, settings and checks. On a loaded machine, run both versions at the same time.
- Report sample counts, median, spread, longest delays and missed deadlines. Separate misses, failures, cancellations and timeouts from successes. A result measured on only one version gives no timing comparison.
- Keep every correct change that reduces work, however small the saving, even when its effect on time falls within run variation. Remove a change only if its result is wrong or it adds work without a greater saving elsewhere.
- Claim only what the measurements establish. Report counts separately from elapsed time. Report a timing difference within run variation as undecided. If the batch slows the request by more than that variation, repair it before adoption.

## Guard the saving

A benchmark measures only the revisions it ran on. A later change can restore unnecessary work while returning the same answer. Keep a unit test with a deterministic [work-count guard](../development/testing/unit.md#work-count-guards) that limits the work per request and allows a different algorithm to do less.

For example, a reader can return the right value after loading every payload. Request one of two independent payloads from a fresh source. Require a read of the requested payload and none of the other. If the reader promises reuse, repeat the request and require no reload. Replace the requested payload at the source and require a fresh read and the new value.
