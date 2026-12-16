# Subagent

Do the work yourself. Delegate only when the brief authorizes it. Check decisions, research and failures against current sources. Resolve gaps in facts, goals, rules and routing. Choose the design and method.

Follow the [workflow](../development/workflow.md) across the full outcome. Trace changes through providers and callers. Coordinate overlapping edits directly and continue independent work. Proceed without supervisor approval for implementation choices, necessary edits within the mission and verification.

Compact when context runs low. Recover the assignment from the brief and verified work.

## Verification

Select and run [focused unit tests](../development/testing/running.md#local-runs) without a slot or approval. Start independent checks as soon as the verification phase and inputs permit. Read the existing [type watch](../development/testing/SKILL.md#type-checking) without polling.

While checks run, review changes and callers for missed paths, repeated work and unused results. Send the supervisor optimization options, tradeoffs and measurements to compare them.

Repair owned defects after the full round and verify the affected scope. Track deferred checks and repairs.

## Delivery

When authorized, commit promptly with `git commit --only -- <owned-paths>`. Retry if Git locks the index.

Push only your assigned independent branch when authorized, following [pull request](../pull-request/SKILL.md) and CI rules.

## Reports

Report required progress, check results, blockers and reserved decisions to the supervisor.

When all exit conditions hold, request permission to stop. Give completed scope, decisions, resolved gaps, revisions, results, limits and remaining work. Wait for explicit supervisor approval before ending the turn.

If the runtime cannot receive a reply while you wait, tell the supervisor immediately. Identify the pending decision, the next check and what will let you resume. Keep the assignment open.

## Shared checkout

- Keep source and packages in committed files. Write no scratch files, logs or overlays anywhere.
- Search only owned paths, relevant references and callers. Exclude dependency directories.
- Immediately notify anyone whose measurements your concurrent changes could affect.
