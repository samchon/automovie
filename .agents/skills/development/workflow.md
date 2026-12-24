# Workflow

Run each mission in three steps. Finish each step over the whole scope before starting the next.

1. [Research](#research) the whole scope.
2. Develop the whole scope, changing each part together with everything that uses it.
3. Verify the whole scope in each [round](#rounds).

## Research

Research is finished when a source, a measurement or an experiment has established each of these:

- every requirement of the scope, and every defect that an inspection of the whole scope shows, reported or not;
- the cause of each defect, confirmed by a [check that could disprove it](repair.md#before-editing);
- the established methods for the work, each read at its source and never recalled from memory, and why the chosen one fits, unless it is [prescribed](#prescribed-methods);
- everything that uses or conflicts with what will change, and what has already been tried.

Never develop on a guess. Research it until it is confirmed or disproved.

## Rounds

A round is one finished pass of checks: a type check with the tests, renders and logs, a review or an inspection. Collect all its findings before fixing any.

Research the cause of every finding. Then fix the findings by cause, with their side effects across the scope, in one batch and never one symptom at a time. The next round checks the batch.

When the next round finds a failure the batch caused, or a cause the batch claimed to fix, research that cause again.

## Prescribed methods

Implement a prescribed method first and verify the whole affected scope under its original conditions in one round. Never bypass it before that round. If the round disproves the method, change only the disproved premise, record the contrary result and verify again under the same conditions.

## No waiting

Never stop or wait before the mission is complete, unless a pending user decision or a missing authorization blocks every remaining task. While a result or decision is pending, continue with every task that does not depend on it.
