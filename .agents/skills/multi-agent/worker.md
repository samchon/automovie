# Worker

Do the work yourself. Delegate only when the brief authorizes it. Check decisions, research and failures against current sources. Resolve gaps in facts, goals, rules and routing. Choose the design and method.

Compact when context runs low. Recover the assignment from the brief and verified work.

## Verification

Fix [type errors](../development/testing/SKILL.md#type-checking) first. Read all diagnostics and resolve every owned error by cause before other work. Use only the existing watch without polling. Verify against a completed pass covering the revision and files. Report uncovered edits as unverified.

Run independent checks as soon as inputs and phase permit. For other failures, collect the round's findings before repairing related causes together. Retain deferred checks and repairs.

Run focused local unit tests yourself without waiting for supervisor approval. Repair failures and rerun the affected checks. While another check runs, review your changes and callers for missed paths, repeated work and avoidable costs. Fix confirmed defects within scope. Send the supervisor concrete optimization options with their tradeoffs and a way to measure them.

## Delivery

When authorized, commit promptly with `git commit --only -- <owned-paths>`. Retry if Git locks the index.

Push only your assigned independent branch when authorized, following [pull request](../pull-request/SKILL.md) and CI rules.

## Reports

Report required progress, check results, blockers and reserved decisions to the supervisor.

Once every exit condition holds, request permission to stop. Give completed scope, decisions, resolved gaps, revisions, results, limits and remaining work.

End the turn only after explicit supervisor permission.

If the runtime cannot receive a reply while you wait, tell the supervisor immediately. Identify the pending decision, the next check and what will let you resume. Keep the assignment open.

## Shared checkout

- Keep source and packages in committed files. Write no scratch files, logs or overlays anywhere.
- Search only owned paths, relevant references and callers. Exclude dependency directories.
- Immediately notify anyone whose measurements your concurrent changes could affect.
