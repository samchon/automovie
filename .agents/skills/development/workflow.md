# Workflow

Run each mission in three steps. Finish each step over the whole scope before starting the next. Write each step's output in the [working record](#working-record) as the step happens.

1. Research the whole scope, including the uses and collisions of each export. Record the sources read, observations, hypotheses and open questions.
2. Develop the whole scope, changing each export with its readers. Before editing, record the plan, the chosen design and each rejected alternative with the evidence against it.
3. Verify the whole scope in each round. Record each round's checks, its findings grouped by cause and the batch that answers them.

One pass over the whole scope exposes the shared causes and side effects that fixing issues one at a time, or patching each symptom, leaves in place.

## Working record

Keep each assignment's working record in the gitignored `.wiki/` folder at the repository root. Writing it requires no review or approval before the next step.

Add entries in time order. Mark a superseded hypothesis or design as superseded with the evidence against it, and keep its text. Cite a record that another skill prescribes, such as a capture record, instead of copying its entries.

Start the record with one summary of the current state, adopted decisions, open questions and next step. Update the summary whenever one of them changes. A successor, or an agent after compaction, resumes from the summary and reads the entries only for their evidence.

## Rounds

A round is one finished pass of checks: a type check with the tests, renders and logs, a review or an inspection. Collect all its findings before fixing any.

Group the findings by cause as [repair](repair.md#before-editing) describes. Investigate and fix each cause with its side effects across the scope in one batch, never one symptom at a time. The next round checks the batch.

## Prescribed methods

Implement a prescribed method first and verify the whole affected scope under its original conditions in one round. Never bypass it before that round. If the round disproves the method, change only the disproved premise. Record the contrary result and its rationale in the working record, then verify the whole affected scope again under the same conditions.

## No waiting

Never stop or wait before the mission is complete, unless a protected target or a pending user decision blocks every remaining task. While a test, background job, type check, user decision, viewing or another subagent's result is pending, develop, review or research.
