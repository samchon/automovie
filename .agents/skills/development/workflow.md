# Workflow

Run each mission in three steps. Finish each step over the whole scope before starting the next.

1. Research the whole scope, including every use of what will change and every conflict with what exists.
2. Develop the whole scope, changing each part together with everything that uses it.
3. Verify the whole scope in each round.

An early failure hides the failures after it. A fix to one failure can move the failure to a neighbor. Fixing issues one at a time therefore surfaces one failure per round.

## Rounds

A round is one finished pass of checks: a type check with the tests, renders and logs, a review or an inspection. Collect all its findings before fixing any.

Group the findings by cause as [repair](repair.md#before-editing) describes. Investigate and fix each cause with its side effects across the scope in one batch, never one symptom at a time. The next round checks the batch.

When the next round finds a failure the batch caused, or a cause the batch claimed to fix, the batch misidentified that cause. Return the cause to research.

## Prescribed methods

Implement a prescribed method first and verify the whole affected scope under its original conditions in one round. Never bypass it before that round. If the round disproves the method, change only the disproved premise. Record the contrary result and its rationale, then verify the whole affected scope again under the same conditions.

## No waiting

Never stop or wait before the mission is complete, unless a pending user decision or a missing authorization blocks every remaining task. While a test, background job, type check, user decision, viewing or another subagent's result is pending, develop, review or research.
