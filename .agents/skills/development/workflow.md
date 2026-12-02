# Workflow

Run each mission in three steps. Finish each step over the whole scope before starting the next.

1. Research the whole scope, including the uses and collisions of each export.
2. Develop the whole scope, changing each export with its readers.
3. Check the whole scope in one round under [testing](testing.md).

## Why one pass

A complete pass exposes causes and side effects shared across findings.

## Rounds

A round is one finished type check with the tests, renders and logs. Collect all its findings before fixing any.

Group the findings by cause as [repair](repair.md#before-editing) describes. Investigate and fix each cause with its side effects across the scope in one batch, never one symptom at a time. The next round checks the batch.

## No waiting

Continue independent work while a check, worker result or required decision is pending.
