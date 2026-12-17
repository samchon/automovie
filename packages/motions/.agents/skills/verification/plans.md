# Compare execution plans

## Inspect the decision

Require identical plan text for identical declarations. Change one declaration and inspect the diff. Locate the affected definitions, operands, binding stages, demand and effect order. A shared definition should appear once with distinct calls.

## Count actual work

Trace execution order by source occurrence, iteration, revision and attempt. Distinguish placement, retry and settlement, and a skipped search from a reused result. Attribute shared work to the actual producer and count each publication separately.

## Challenge settlement

Permute participant placement order and compare the agreed clocks. Force a failed retry and verify that every role still reads the previous agreement.
