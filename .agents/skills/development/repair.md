# Repair

## Before editing

Read the implementation, callers, contracts and tests to identify the invariants it owns. Reproduce failures at their owning entry points. Keep the inputs and acceptance criteria fixed when comparing causes.

Locate the first stage that violates the contract. Check an observation that could disprove the suspected cause. If it does, revisit the stage's inputs, outputs and algorithm assumptions before changing parameters. If a reference implementation informs the repair, cite its revision and symbol and identify which of its assumptions apply.

When a round returns a cause to research, check the design of the stage that holds it, and simplify or revert that design before another fix.

Group a round's findings by cause. Trace each cause and its fix through consumers, failure and recovery paths, stores, determinism and supported platforms.

## The fix

Fix each cause at its owner by changing, replacing or deleting the defective logic itself, however much existing code that removes. Never keep a defective path and compensate around it with a new branch, special case, fallback, guard, clamp, retry, flag or adapter.

Delete the compensations the fix makes unnecessary, including those that earlier repairs left on the same cause.

Read the fix's diff before it lands. A diff that adds code around the defective lines while those lines stay unchanged is a patch, not a fix. Redo it at the defective logic. If the fix needs a redesign beyond the assignment, report the redesign instead of patching.

## Verification

Run each regression test the repair adds or changes on the unrepaired code before the fix lands. Record the failure it showed where the change records its verification, such as its pull request or commit message. A test that passes there does not guard the defect, so change it until it fails. A test of new behavior that repairs nothing needs no such run.

Check the corrected and preserved behavior of every affected case in the next round.
