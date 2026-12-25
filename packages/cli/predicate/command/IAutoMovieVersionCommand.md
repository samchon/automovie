# src/command/IAutoMovieVersionCommand.ts#IAutoMovieVersionCommand

## @evidence .agents/skills/contracts/clauses.md#complete-scaffold-and-resolving-instructions

A version request writes no file.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-commands-and-honest-refusal

A lone `-v` or `--version` produces it and any other token beside it is refused (src/internal/command/readCliArguments.ts:15-16). `run` prints this package's manifest version (src/internal/command/runCliCommand.ts:58-61), and an unreadable manifest ends with a failure.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#explicit-inputs-and-bounded-effects

Executing it reads only this package's `package.json` and loads neither the host nor the scaffold modules.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-layouts

Unproven. src/internal/command/readCliArguments.test.ts parses `--version` and refuses `-v` with an extra token, but no test or `e2e` step runs the command and reads the printed version. Repair: run `--version` through `AutoMovieCliCommand.run` and compare it with the manifest.

- satisfied: false
