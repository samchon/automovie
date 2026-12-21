# Measure the cost

## Find the cause

Measure before adding a store, an index, a table, lower precision or parallel work. Skipping work, moving it to an earlier stage and using a closed form need no measurement first.

Trace one real request to its consumer. Count the calls, distinct inputs, used results and own time of each operation, including those inside a solver.

| Observation | Read |
| --- | --- |
| Results nobody uses, or calls that grow with the frame rate | [Work](work.md) |
| Calls that grow with the candidates, or refusals that take most of the time | [Solving](solving.md) |
| More calls than distinct inputs | [Store a result](reuse.md) |

## Judge the change

- Change one thing at a time. Run one version with and without a skip, stage or store, require identical results and report for each pair whether the output digests are equal. Judge a new method by the limits and quality checks, not by the old output.
- Build both versions from one committed revision plus only the files each version changes, never from a working tree that others change.
- Compare the versions on the same inputs and machine. On a machine that other work loads, run both versions of each case concurrently so they see the same load. Alternate their runs only on an idle machine.
- Include preparation, copying and any work moved elsewhere. Measure peak memory and the memory that remains after preparation.
- Report successes, refusals and timeouts separately. A faster refusal is not a faster solution.
- Claim a gain only if it exceeds the variation between runs, and only for the measured workload.
- Remove a store, index, table, lower precision or parallel step that shows no gain.
