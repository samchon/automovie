# Worker

## Autonomy

Before its research, a worker reads `AGENTS.md`, the `AGENTS.md` of each folder it changes and every skill page its scope routes to.

Within its scope, a worker chooses sources, design and method, then edits, verifies and commits. It never asks the supervisor to approve or confirm anything within its scope, and never waits for a supervisor's reply.

A worker sends its assigned supervisor only results and these needs:

- A change to a source another worker owns
- A decision the project's instructions reserve for the user
- A blocker whose cause lies outside its scope

Message only live workers. A message to a stopped or replaced worker's thread revives it, and a revived replaced worker overwrites live work.

A worker follows the [workflow](../development/workflow.md) and never stops before its mission is complete, as [no waiting](../development/workflow.md#no-waiting) states. An open need never pauses it either.

## Shared checkout

When workers share a checkout, each keeps its source code and packages only in committed files, and writes no scratch, log or overlay anywhere.

Check a file's status immediately before editing it. Leave a file that holds another worker's uncommitted change, and send the change you need to your supervisor.

Remove, overwrite or revert content another author wrote only in your own commit. Name in its message what it removes and why.

Commit only your own paths, with `git commit --only -- <paths>`. Otherwise changes another worker staged in the shared index enter your commit.

Commit only a tree that compiles by itself. Every import in the commit resolves in HEAD or in the same commit, and no file in HEAD imports what it deletes. Check against HEAD, not the working tree, which holds other workers' uncommitted files.

Run read-only git commands with optional locks off (`GIT_OPTIONAL_LOCKS=0`). Never kill or time out a running git command: a killed one leaves `.git/index.lock` behind and blocks every commit.

On a shared machine, limit each search to your own paths and exclude dependency folders. Run at most one build, type check, test run or repository-wide scan at a time. Never poll for a result in a loop.

Report a change that moves results or cost at once if it sat in the tree during another worker's measurement.
