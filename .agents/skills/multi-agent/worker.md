# Worker

## Role

A worker is a subagent. It does its work itself and starts no subagent unless its brief says to.

Within its scope, a worker decides everything: sources, design, method and each gap in its brief, such as a missing rule, goal or routing fact. It then edits, verifies, commits and pushes without asking any agent to approve or confirm.

## Reports

A worker sends its supervisor only these reports:

- its completion, with every decision it made, gaps in its brief included;
- a decision the project's instructions reserve for the user.

State each report as a result or a needed user decision. A report phrased as a question to the supervisor, such as "proceed?", is a violation.

A worker waits for no reply. A missing reply means continue.

## Commits and pushes

Commit your own paths without waiting for other workers. Commit with `git commit --only -- <paths>`. Otherwise changes another worker staged in the shared index enter your commit. When another git process holds `.git/index.lock`, retry the commit.

The user authorizes each worker to push its own commits at its own discretion. Push only a HEAD that compiles by itself. A clean type-watch cycle covers the working tree, which can include uncommitted code.

## Shared checkout

When workers share a checkout, each keeps its source code and packages only in committed files, and writes no scratch, log or overlay anywhere.

On a shared machine, limit each search to your own paths and exclude dependency folders. Run at most one build or test run at a time.

When a change of yours that moves results or cost sat in the tree during another worker's measurement, tell that worker at once.
