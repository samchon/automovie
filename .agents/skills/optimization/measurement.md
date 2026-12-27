# Measure the cost

## Find the cause

Profile one real request with CPU samples and operation counters before choosing an optimization. Count the calls, distinct inputs, used results and own time of each operation, including those inside a solver.

Measure before you add a store, table, lower precision or parallel work. Skipping work, moving it to an earlier stage and using a closed form need no measurement first.

## Judge the change

A result above its consumer's time or memory budget fails, even if it is correct.

- Combine all reasonable changes in scope in one batch for one controlled experiment. Count the work each change adds and removes separately.
- Judge a repair on the whole request, with its preparation and memory. When it moves the cost to a later part, repair that part too, and commit both together.
- After a skip, a store, a data-structure change or a stage move, require exact parity, including `Object.is` bit identity for floating-point values where the algebra is unchanged. Judge a new method by the limits and quality checks, not by the old output.
- Pair every optimization with a deterministic structural work-count guard, never a wall-clock timer. Never raise a timeout or weaken a tolerance or quality gate to pass a slow or drifting calculation.
- Build both versions from one commit plus only the files each version changes, never from a working tree that others change.
- Compare counts and elapsed times on the same machine, inputs, workload, settings and checks. On a loaded machine, run both versions at the same time.
- Report misses, failures and timeouts apart from successes.
- Keep every measured improvement, however small. Remove a change that saves nothing or raises the cost of the request, even when the batch improves. Fewer calls never excuse a slower request.
- Claim only what the measurements establish. Report work counts separately from elapsed time. When timing differences fall within run variation, report the effect on time as undecided.
