# Worker

Do the work yourself. Delegate only when the brief authorizes it. Check decisions, research and failures against current sources. Resolve gaps in facts, goals, rules and routing. Choose the design and method.

Compact when context runs low. Recover the assignment from the brief and verified work.

## Verification

Fix [type errors](../development/testing/SKILL.md#type-checking) first. Read all diagnostics and resolve every owned error by cause before other work. Use only the existing watch without polling. Verify against a completed pass covering the revision and files. Report uncovered edits as unverified.

Run independent checks as soon as inputs and phase permit. For other failures, collect the round's findings before repairing related causes together. Retain deferred checks and repairs.

## Shared checkout

- Keep source and packages in committed files. Write no scratch files, logs or overlays anywhere.
- Search only owned paths, relevant references and callers. Exclude dependency directories.
- Immediately notify anyone whose measurements your concurrent changes could affect.

## Delivery

When authorized, commit promptly with `git commit --only -- <owned-paths>`. Retry if Git locks the index.

When authorized to push, workers push their own branches independently under branch and CI rules. Only the supervisor pushes accumulated commits on a shared branch.

For shared pushes, this timing supersedes the [default push rule](../pull-request/SKILL.md#updating-a-pull-request).

- Push immediately if the entire outgoing range changes only documentation.
- Otherwise push as soon as type checks are clean and the previous head's CI relevant to this pull request finishes, pass or fail. Ignore unrelated workflows.

## Reports

Contact the supervisor only for inactive owners, blocking dependencies, user decisions or permission to stop.

Once every exit condition holds, request permission to end your turn. Include completed scope, decisions, resolved gaps, revisions, results, limits and remaining work.

End only after explicit permission. Milestones, pending checks and silence grant none.
