# src/command/IAutoMovieHelpCommand.ts#IAutoMovieHelpCommand

## @evidence .agents/skills/contracts/clauses.md#complete-scaffold-and-resolving-instructions

A help request writes no file.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-commands-and-honest-refusal

Exactly the documented token lists produce it (src/internal/command/readCliArguments.ts:12-20): none, a lone help flag, or one after `create` or `add`. A lone help flag with any other token is refused by name. `run` prints the launcher's usage and then the production host's help or the setup steps (src/internal/command/runCliCommand.ts:45-57), and a host that fails to load ends with a failure.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#explicit-inputs-and-bounded-effects

Executing it reads the working directory's host and writes only to stdout and stderr. src/internal/command/runCliCommand.test.ts asserts that the folder stays empty without a host.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-layouts

src/internal/command/readCliArguments.test.ts parses all five forms; runCliCommand.test.ts runs it without a host and forwards `--help` to an installed one. CI `unit (rest)` job 160235514070 on `0c3c9c9833` passed them.

- satisfied: true
