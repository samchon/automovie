# Measure the cost

## Find the cause

Measure before adding a store, an index, a table, lower precision or parallel work. Skipping work, moving it to an earlier stage and using a closed form need no measurement first.

Trace one real request to its consumer. Count the calls, distinct inputs, used results and own time of each operation, including those inside a solver.

## Judge the change

A result that passes its checks above its consumer's time or memory budget fails. Fix its cost in the same change.

- Run one version with and without a skip, stage or store, require identical results and report for each pair whether the output digests are equal. Judge a new method by the limits and quality checks, not by the old output.
- Build both versions from one committed revision plus only the files each version changes, never from a working tree that others change.
- Compare the versions on the same inputs and machine. On a machine that other work loads, run both versions of each case concurrently so they see the same load.
- Include preparation, copying, memory and any work moved elsewhere.
- Report successes, missed targets, failures and timeouts separately. A faster failure is not a faster solution.
- Claim a gain only if it exceeds the variation between runs, and only for the measured workload.
- Remove a store, index, table, lower precision or parallel step that shows no gain.
