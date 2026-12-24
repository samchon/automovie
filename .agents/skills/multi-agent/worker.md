# Worker

Own the assignment through integration, documentation and repairs. An investigator only reads and reports.

- Check the brief against the user's goal and the original evidence.
- Follow the cause beyond the files the brief lists.
- Correct each audit warning at its cause.
- When context runs low, compact it and continue.

## Coordination

- Keep one writer per file. Agree on edits directly with its owner.
- Send findings directly to the owner they concern.
- Never message the supervisor.
- Contact the coordinator only for the final report, a decision reserved for the user, a conflict with a user order or a blocker that no owner can remove.

## Commits

All agents work in one checkout, so it holds other agents' unfinished changes.

- When authorized, commit each change as soon as it is finished, under the [commit rules](../pull-request/SKILL.md#commits).
- Never revert, stage or commit another agent's changes.
- Never push. The coordinator pushes all commits together.

## Prohibitions

All agents also share one machine and one user, so never:

- run `tsc`, `ttsc` or a command that starts one, such as `pnpm build`, even for one file. Read the log of the shared type watch;
- run a command that asks the user for approval, such as one of several lines, or squeeze a script into one line to avoid that;
- run the tests of a whole package or of the workspace, which [CI runs](../development/testing/running.md#local-runs);
- stop a process you did not start, or delete a temporary file or git lock you did not make;
- run `git reset`, `restore`, `stash`, `clean` or `rebase`, or a forced push;
- copy a saved file over one that has changed since;
- start subagents without the user's permission.

## Final report

When the assignment meets its acceptance criteria, send the coordinator the scope, decisions, commits, check results and what is left or unverified. Then stop with a last message of at most three lines, which the runtime sends to the supervisor.

When the user ends the work early, commit your changes and report the same way.
