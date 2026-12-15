# Worker

## Carry out the assignment

Do the assigned work yourself. Start a subagent only if the brief authorizes it.

Resolve gaps in sources, rules, goals and routing within your scope. Choose the design and method. Implement the change and verify it.

## Shared checkout

Keep source and packages in committed files. Write no scratch files, logs or overlays anywhere.

Limit searches to your paths and exclude dependencies.

If your changes were present during another worker's measurement and could affect the result or cost, tell that worker immediately.

## Publish changes

When authorized to commit, use `git commit --only -- <paths>` to exclude changes other workers staged. Retry if another Git process holds `.git/index.lock`.

When authorized to push, follow the session's branch and CI rules.

Do not wait for other workers to commit or push.

## Reports

Send the supervisor only the following messages.

- State the choice when a decision belongs to the user.
- Identify a dependency that blocks the remaining steps or a request whose owner is inactive.
- In your [request to stop](continuing.md#permission-to-stop), explain your decisions, how you filled gaps in the brief and any unresolved limits.
