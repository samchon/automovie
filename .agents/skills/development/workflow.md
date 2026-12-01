# Workflow

Run each mission in three steps. Finish each step over the whole scope before starting the next.

1. Research the whole scope, including the uses and collisions of each export.
2. Develop the whole scope, changing each export with its readers.
3. Check the whole scope in one round under [validation](validation.md).

Fixing issues one at a time leaves their shared causes in place, so fixing A breaks B, B breaks C and C breaks A again. Only researching, developing and testing the whole scope as one process exposes those causes and their side effects.

## Rounds

A round is one finished type-check cycle with the tests, renders and logs. Collect all its findings before fixing any. Group them by cause as [repair](repair.md#before-editing) describes, and fix each cause with its side effects across the scope in one batch. Never patch one symptom at a time. The next round checks the batch.

## No waiting

Never stop or wait before the mission is complete. While a test, background job, type check or another worker's result is pending, develop, review or research.
