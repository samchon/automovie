# Cost

Trace a real request from input capture to the result the caller consumes. Count reads, builds and repeated evaluations by operation and execution order. Identify the input that triggered each rebuild. Include fallbacks to complete construction.

## Compare workloads

Compare direct and prepared paths separately for a cold full build, a first selected read, repeated reads and edits. Match inputs, requested outputs, detail, precision and environment. Verify equivalent results before comparing times.

## Account for overhead

Charge planning, validation, copying and publication. Report elapsed time, peak memory and retained data separately. Keep the direct path where reuse costs more than it saves. Preview timings cannot establish delivery savings.

Measure reuse over the consumer's actual lifetime. Include a repeated request, a changed request and an undo. Verify what remains reachable after cancellation and disposal.
