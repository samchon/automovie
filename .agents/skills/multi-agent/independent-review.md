# Independent assessments

Use the assessment the user explicitly requested. Keep the assessment independent of implementation. Follow the [stop procedure](subagent.md#stopping) after reporting.

## When work stalls

Give three advisers the same problem, constraints and prior attempts. Each investigates the whole problem independently and chooses a method. Let their evidence and conclusions overlap.

Each adviser sends a recommendation, supporting evidence and the main uncertainty before reading the others' reports.

The supervisor checks the recommendations against the original case and proposes the next step to the user. If evidence conflicts, identify the smallest test that could settle it.

## After implementation

For adversarial review, select reviewers independent of the authors. Supply the revision, scope, acceptance criteria and check results. Retain reviewers across rounds unless independence requires a change.

Apply the [review rules](../review/SKILL.md#review-rules). Check unmet requirements, counterexamples, regressions and hidden consumer costs. Identify defects the checks could miss, redundant cases, repeated setup and cheaper tests that preserve coverage.

Report each finding with its location, impact and evidence. List unverified claims. Leave repairs to the authors.

The supervisor groups confirmed findings by cause and returns them to the owners. Repeat the independent review after repairs before reporting the [outcome](../review/SKILL.md#overall-self-review).
