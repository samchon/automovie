# src/command/IAutoMovieProductionCommand.ts#IAutoMovieProductionCommand

## @evidence .agents/skills/contracts/clauses.md#complete-scaffold-and-resolving-instructions

A forwarded command installs nothing; the production's host runs it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-commands-and-honest-refusal

Every first token that is not the launcher's own keeps the whole list in order (src/internal/command/readCliArguments.ts:17-18). The host receives the original argument vector and its status is returned; without a host the launcher names the command, the folder and the setup steps and exits 1 (src/internal/command/runCliCommand.ts:62-70).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#explicit-inputs-and-bounded-effects

The host is looked up from the production's own folder, never from `NODE_PATH` or the launcher's packages (src/internal/command/loadProductionHost.ts:16-35), and loads only when a command needs it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-layouts

src/internal/command/readCliArguments.test.ts varies commands, a repeated option and a Korean value; runCliCommand.test.ts forwards to a fake host and checks the vector and status; loadProductionHost.test.ts varies an outside host, a release without an executable and a failing one. CI `unit (rest)` job 160235514070 on `0c3c9c9833` passed them.

- satisfied: true
