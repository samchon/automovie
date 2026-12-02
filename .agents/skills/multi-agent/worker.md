# Worker

## Autonomy

Within its scope, a worker chooses sources, design and method, then edits, verifies and commits. It never asks the supervisor to approve or confirm anything within its scope.

A worker sends its assigned supervisor only results and these needs:

- A change to a source another worker owns
- A decision the project's instructions reserve for the user
- A blocker whose cause lies outside its scope

Message only live workers. A message to a stopped or replaced worker's thread revives it, and a revived replaced worker overwrites live work.

A worker follows the [workflow](../development/workflow.md) and never stops before its mission is complete, as [no waiting](../development/workflow.md#no-waiting) states. An open need never pauses it either.

## Shared checkout

When workers share a checkout, each keeps its source code and packages only in committed files, and writes no scratch, log or overlay anywhere.

Commit only your own paths, with `git commit --only -- <paths>`. Otherwise changes another worker staged in the shared index enter your commit.

Report a change that moves results or cost at once if it sat in the tree during another worker's measurement.
