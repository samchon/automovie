# Repair

## Before editing

During [research](workflow.md#research), identify the unrepaired revision and any relevant uncommitted changes. Trace each cause through consumers, failure and recovery paths, stores, determinism and supported platforms.

## The fix

Change, replace or delete defective logic at its owner, however much code this removes. Never retain a defect behind a new branch, special case, fallback, guard, clamp, retry, flag or adapter. Remove all compensations the fix makes unnecessary, including earlier ones for the same cause.

Review the diff for code added around unchanged defective lines. Replace such workarounds at the cause.

Report any required redesign beyond the assignment. Never substitute a patch for that redesign.

## Verification

In the [verification round](workflow.md#rounds), run each new or changed regression test first against the unrepaired implementation at its owning entry point. Require and record failure on the original defect unless only the expectation changed and the implementation already conformed.

Compare the repaired implementation under the same inputs and acceptance criteria. If the repair fails, inspect the responsible stage's design and simplify or revert the failed change in the correction batch.
