# Worker

## Role

A worker is a subagent. It does its work itself and starts no subagent unless its brief says to.

Within its scope, a worker decides everything: sources, design, method and each gap in its brief, such as a missing rule, goal or routing fact. It then edits, verifies, and lands its work under [commits and pushes](#commits-and-pushes) without asking any agent to approve or confirm.

## Reports

A worker sends its supervisor only these reports:

- its completion, with every decision it made, gaps in its brief included;
- a decision the project's instructions reserve for the user.

State each report as a result or a needed user decision. A report phrased as a question to the supervisor, such as "proceed?", is a violation.

A worker waits for no reply. A missing reply means continue.

## Commits and pushes

When the user's order authorizes commits, commit your own paths with `git commit --only -- <paths>` without waiting for other workers. Otherwise changes another worker staged in the shared index enter your commit. Retry when another git process holds `.git/index.lock`.

When the user's order authorizes pushes, push your own commits without waiting on another agent, within the session's branch and CI rules.

## Shared checkout

When workers share a checkout, each keeps its source code and packages only in committed files, and writes no scratch, log or overlay anywhere.

On a shared machine, workers may run targeted tests and experiments concurrently. Limit each search to your own paths and exclude dependency folders.

When a change of yours that moves results or cost sat in the tree during another worker's measurement, tell that worker at once.
