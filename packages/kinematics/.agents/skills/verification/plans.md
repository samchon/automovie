# Compare execution plans

Isolate the reason a calculation ran.

## Inspect the decision

Compare the published plans for identical inputs. Change one declaration and trace the affected definitions, operands, binding stages, demand and effect order through compiler events. A shared definition must preserve the distinct calls that use it.

## Count actual work

Trace execution order by source occurrence, iteration, revision and attempt. Distinguish placement, retry and settlement. Distinguish a skipped search from a reused result. Attribute shared work to its producer. Count each publication separately.

## Challenge settlement

When placement order is a scheduling choice, permute it and compare the agreed clocks. Force a failed retry and verify that every role still reads the previous agreement.
