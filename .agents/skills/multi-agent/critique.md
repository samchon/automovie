# Adversarial review

When the user requests adversarial review, start after implementation. Select reviewers independent of the authors. Supply the revision, scope, acceptance criteria and check results.

Apply the [review rules](../review/SKILL.md#review-rules). Check unmet requirements, counterexamples, regressions and hidden consumer costs.

Identify defects the checks could miss, redundant cases, repeated setup and cheaper tests that preserve coverage.

Report each finding with its location, impact and evidence. List unverified claims. Leave repairs to the authors.

The supervisor groups confirmed findings by cause and returns them to the owners. Repeat the independent review after repairs before reporting the [outcome](../review/SKILL.md#overall-self-review). Retain reviewers across rounds unless independence requires a change.

Reviewers follow the [stop procedure](worker.md#stopping) after reporting.
