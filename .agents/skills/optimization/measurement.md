# Measure the cost

## Find the cause

Profile one real request with CPU samples and operation counters before choosing an optimization. Count the calls, distinct inputs, used results and own time of each operation, including those inside a solver.

Measure before you add a store, table, lower precision or parallel work. Skipping work, moving it to an earlier stage and using a closed form need no measurement first.

## Judge the change

A result above its consumer's time or memory budget fails, even if it is correct.

- Judge a repair on the whole request, with its preparation and memory. When it moves the cost to a later part, repair that part too, and commit both together.
- After a skip, a store, a data-structure change or a stage move, require exact parity, including `Object.is` bit identity for floating-point values where the algebra is unchanged. Judge a new method by the limits and quality checks, not by the old output.
- Pair every optimization with a deterministic structural work-count guard, never a wall-clock timer. Never raise a timeout or weaken a tolerance or quality gate to pass a slow or drifting calculation.
- Build both versions from one commit plus only the files each version changes, never from a working tree that others change.
- Compare on the same inputs and machine. On a loaded machine, run both versions at the same time.
- Report misses, failures and timeouts apart from successes.
- Claim a gain only if it exceeds the variation between runs. Remove a store, table, lower precision or parallel step that shows none, judged together with the repairs it belongs to.
