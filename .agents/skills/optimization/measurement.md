# Measure the cost

## Find the cause

Measure before adding a store, an index, a table, lower precision or parallel work. Skipping work, moving it to an earlier stage and using a closed form need no measurement first.

Trace one real request to its consumer. Count the calls, distinct inputs, used results and own time of each operation, including those inside a solver.

| Observation | Read |
| --- | --- |
| Results nobody uses, or calls that grow with the frame rate | [Work](work.md) |
| Calls that grow with the candidates, or refusals that take most of the time | [Solving](solving.md) |
| More calls than distinct inputs | [Reuse](reuse.md) |

## Judge the change

- Change one thing at a time. Run one version with and without a skip, stage or store, and require identical results. Judge a new method by the limits and quality checks, not by the old output.
- Compare the versions on the same inputs, machine and load. Alternate their runs.
- Include preparation, copying and any work moved elsewhere. Measure peak memory and the memory that remains after preparation.
- Report successes, refusals and timeouts separately. A faster refusal is not a faster solution.
- Claim a gain only if it exceeds the variation between runs, and only for the measured workload.
- Remove a store, index, table, lower precision or parallel step that shows no gain.
