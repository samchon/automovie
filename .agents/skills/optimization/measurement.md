# Measure the cost

## Find the cause

Prove every optimization with deterministic [work-count guards](../development/testing/unit.md#work-count-guards) and exact parity unit tests. Always count operations before adding a store or table or lowering precision; otherwise you may omit pre-change counting when removing work, moving it earlier or using an exact closed form. Run no local benchmark, profile or wall-clock timing on the development host unless the user explicitly orders one. Mark any performance claim without a work-count unit test as not proven. [Judge every change](#judge-the-change).

- Trace even fast or rarely used paths through their helpers. Include startup, a single lookup, early returns, failures and undo. Record any gaps.
- Count calls, visits, allocations and distinct inputs at existing boundaries, including inside solvers. Trace results to their readers and count used and unused results separately.
- For each access pattern, compare saved work with added setup, maintenance, fallback and release in like units. Count discarded work and peak live entries, including obsolete entries still awaiting removal.
- Where memory access limits throughput, compare indirect or strided reads with contiguous reads at equal work. Include the cost of rearranging the data and the bytes moved.

## Instancing and GPU acceleration

Consider instancing or GPU acceleration only after a counted analysis proves that removing the bottleneck cuts total work by a large factor. Include setup, packing, uploads, synchronization, readback, work still required on the CPU and release. Measure peak host and device memory separately. Verify quality and observable results on the target backend. Never use JavaScript workers to parallelize a calculation.

## Judge the change

Reject even correct results over the consumer's time or memory budget.

- Verify all reasonable changes in scope together with deterministic work counts on the same inputs, workload, settings and checks against one consistent baseline. Count work added and saved by each change, and check cold preparation, first read, repeated reads and edits separately where they occur. Record allocations, peak live bytes (including transient buffers and tables) and retained bytes separately; heap samples before and after a run cannot establish peak live bytes. When a change shifts cost to a later stage, repair that stage too and commit both together.
- After a skip, a store, a data-structure change or a stage move, require exact parity, including `Object.is` bit identity for floating-point values where the algebra is unchanged. Judge a new method by the limits and quality checks, not by the old output.
- [Guard the saving](#guard-the-saving) for every optimization with a permanent unit test and a control that fails on the unoptimized path. Never raise a timeout or weaken a tolerance or quality gate to pass a slow or drifting calculation.
- Build both versions from one commit plus each version's changes alone. Never build from a tree others are changing.
- Keep every proven, correct reduction, however small, even on a fast or rarely used path. Extra lines of code alone never disqualify a saving. Omit a change that only adds code when the comparison shows no benefit. Remove a change only if its result is wrong or it adds work without a greater saving elsewhere.
- Claim only what the unit tests establish. Report any unverified time gain as not proven.

## Guard the saving

A benchmark covers only the revisions measured. Later changes can restore unnecessary work without changing the result. Keep a deterministic [work-count guard](../development/testing/unit.md#work-count-guards) in a unit test that bounds work per request and allows cheaper algorithms.

On the first call through the consumer, count the work of choosing a method and the preparation for each alternative separately. Require zero preparation specific to an unselected method. Change the request, model or context so the work becomes necessary and verify it occurs, including for a required check.

For example, request one of two independent payloads from a fresh source. Require a read of the requested payload and none of the other. If the reader promises reuse, repeat the request and require no reload. Replace the payload at the source and require a fresh read and the new value.

A work budget sets an upper bound. Claim minimal work only when a lower bound shows why no sufficient method can do less.
