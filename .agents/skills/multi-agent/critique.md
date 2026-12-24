# Adversarial review

## Coordinator

Start after implementation and only at the user's request. Choose reviewers independent of the authors. Give them the revision, scope, acceptance criteria and check results.

Return confirmed findings to their owners for repair under the [workflow](../development/workflow.md#rounds). Repeat the review after repairs with the same reviewers unless they lose independence. Record the [outcome](../review/SKILL.md#overall-self-review) in the status the supervisor posts to the user.

## Reviewer

Use the [review rules](../review/SKILL.md#review-rules) for inspection only. Leave repairs to the authors.

- Test the implementation against the requirements and look for counterexamples.
- Trace regressions and costs to affected consumers.
- Identify defects the checks could miss in core behavior, boundary cases and failures.
- Find redundant cases, repeated setup and cheaper tests that preserve coverage.

Send the coordinator each finding's location, impact and evidence. List unverified claims.
