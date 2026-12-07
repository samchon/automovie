# Work-count guards

A work-count guard is a unit case that asserts the work an operation promises to bound. Give every optimization and every value prepared once a guard. Without one, a later change can move preparation into the sampling path and still pass every output check.

## Before the change

State the suspected cause, the work the change should save and the expected time savings.

## Observation

Count preparations, fixed input reads, visited candidates or rebuilds through existing typed inputs and readers, such as a counting getter on an input. Keep production signatures free of test-only parameters and observers.

## Cases

| Work | Case |
| --- | --- |
| Fixed preparation | Required work before sampling, none during sampling |
| Bounded by demand | Input size and requested outputs varied independently |
| Reuse by value | Fresh equivalent inputs, then a changed dependency |
| Independent readers | Readers interleaved, each state kept separate |

For fixed preparation, read in repeated, reversed, shuffled and interleaved order, and require zero further preparation. For reuse by value, the changed dependency must expose a stale result.

## Proof

Run the guard on the original extra work and record its failure as [repair](../repair.md#the-fix) describes. If the old path is gone, run it on a controlled reproduction of the extra work.

Verify outputs, contacts, tolerances and refusals in separate assertions. When the change claims identical output, compare signed zero, IEEE values and refusal order exactly on the same inputs.

## Elapsed time

Keep elapsed time out of unit assertions. Measure preparation, sampling and rendering separately, and keep CPU time apart from GPU and presentation time. Compare before and after with the same inputs, sampling workload and host conditions.
