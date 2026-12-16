# Adversarial review

Start only after the team finishes and the user explicitly requests adversarial review. The supervisor selects reviewers independent of the authors and supplies the revision, scope, acceptance criteria and check results.

Use the [review rules](../review/SKILL.md#review-rules) to challenge the result. Leave repairs to the authors.

- Look for unmet requirements, counterexamples, regressions and hidden costs in consumers.
- Show which defects the checks could miss, including gaps in unit coverage of core behavior, boundaries and failures.
- Identify redundant cases, repeated setup and cheaper tests that preserve coverage.

Report each finding to the supervisor with its location, impact and evidence. List unverified claims.

The supervisor groups confirmed defects by cause and returns them to their owners. Repeat the independent review after repairs before reporting the [outcome](../review/SKILL.md#overall-self-review) to the user.
