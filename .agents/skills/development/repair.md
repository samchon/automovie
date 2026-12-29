# Repair

## Before editing

Reproduce the failure at its owning entry point. Identify the first contract violation. Before editing, test a prediction that could disprove the suspected cause. Hold inputs and acceptance criteria fixed when comparing causes.

When a fix fails its round, inspect the responsible stage's design and simplify or revert it before another fix.

Trace each cause and its fix through consumers, failure and recovery paths, stores, determinism and supported platforms.

## The fix

Change, replace or delete defective logic at its owner, however much code this removes. Never retain a defect behind a new branch, special case, fallback, guard, clamp, retry, flag or adapter. Remove all compensations the fix makes unnecessary, including earlier ones for the same cause.

Read the diff before committing. Redo fixes that add code around unchanged defective lines.

Report any required redesign beyond the assignment. Never substitute a patch for that redesign.

## Verification

Before committing, run each new or changed regression test on the unrepaired code. Require failure on the defect it guards. Record the failure with verification results. A corrected expectation alone need not fail on a conforming implementation.

Check the corrected and preserved behavior of every affected case in the next round.
