# Repair

## Before editing

Read the implementation, callers, contracts and tests to identify the invariants it owns. Reproduce failures at their owning entry points. Keep the inputs and acceptance criteria fixed when comparing causes.

Locate the first stage that violates the contract. Check an observation that could disprove the suspected cause. If it does, revisit the stage's inputs, outputs and algorithm assumptions before changing parameters or adding fallbacks. If a reference implementation informs the repair, cite its revision and symbol and identify which of its assumptions apply.

Group a round's findings by cause. Trace each cause and fix through consumers, failure and recovery paths, stores, determinism and supported platforms.

## The fix

Fix each cause at its owner and delete the compensations the fix makes unnecessary.

Before the fix lands, run each regression test the repair adds or changes on the unrepaired code. Record the failure it showed where the change records its verification, such as its pull request or commit message. A test that passes there does not guard the defect, so change it until it fails. A test of new behavior that repairs nothing needs no such run.

Verify the corrected and preserved behavior of every affected case with the development checks.
