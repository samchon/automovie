# Workflow

Complete each step across the whole mission before starting the next.

1. [Research](#research) the scope.
2. Develop each part together with all its consumers.
3. Verify the whole scope each [round](#rounds).

## Research

Before development, establish all of the following from sources, measurements or experiments.

- All requirements, plus every defect found by inspecting the whole scope, reported or not
- Each defect's cause, confirmed by a [check that could disprove it](repair.md#before-editing)
- Established methods studied at their sources, never recalled from memory
- Why the chosen method fits, unless [prescribed](#prescribed-methods)
- All consumers, conflicts and prior attempts

Never develop on a guess.

## Rounds

A round is one complete pass, such as a type check with tests, renders and logs, a review or an inspection. Collect all findings before fixing any.

Once all causes are confirmed, fix them and their effects across the scope in one batch. Never fix symptoms individually. Check the batch in the next round.

Investigate the cause again if the next round exposes a failure the batch introduced or a cause it was meant to correct.

## Prescribed methods

First implement the prescribed method and verify the whole affected scope in one round under the original conditions. Only if that round disproves it, change just the disproved premise, record the contrary result and repeat verification under the same conditions.

## No waiting

Continue until completion unless a pending user decision or missing authorization blocks every remaining task. While results or decisions are pending, pursue all independent work.
