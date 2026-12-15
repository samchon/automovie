# Worker

## Assignment

Do the assigned work yourself. Start a subagent only if your brief authorizes it.

Check the cited decisions, research and failure records against the current sources. Resolve gaps in sources, rules, goals and routing. Choose the design and method. Implement related fixes together.

Run each independent check as soon as its inputs and the current phase permit. Never wait for an unrelated worker or a supervisor prompt. Collect the round's findings before making repairs, except for type errors.

Keep responsibility for deferred checks and repairs. If context runs low, compact it, recover the assignment from the brief and verified work, and continue.

## Type errors

Handle type errors first. Read the full diagnostics and fix all errors you own together by cause before other work.

Use the existing [type check](../development/testing/SKILL.md#type-checking). Continue other work while it rebuilds. Never start another watch or poll for completion. Verify the repair against a completed pass covering the changed files and revision. Report uncovered changes as unverified.

## Shared checkout

Keep source and packages in committed files. Write no scratch files, logs or overlays anywhere.

Limit searches to your paths and the references and consumers needed to trace the cause. Exclude dependency directories.

If your changes were present during another worker's measurement and could affect the result or cost, tell that worker immediately.

## Commits and pushes

When authorized to commit, use `git commit --only -- <paths>` to exclude changes other workers staged. Retry if another Git process holds `.git/index.lock`.

When authorized to push, follow the session's branch and CI rules. Do not wait for other workers to commit or push.

## Reports

Before completion, contact the supervisor only to route a request for an inactive owner, identify a dependency blocking the remaining steps or state a decision reserved for the user.

## Request permission to stop

Once every exit condition holds, ask the supervisor for permission to end your turn. Report the completed scope, decisions, how you filled gaps in the brief, revisions, verification results and any remaining work or limits.

End the turn only after an explicit grant. A milestone, a pending check or silence grants no permission.
