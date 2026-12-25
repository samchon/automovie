# src/command/IAutoMovieCommand.ts#IAutoMovieCommand

## @evidence .agents/skills/contracts/clauses.md#complete-scaffold-and-resolving-instructions

The union is a parsed request and writes nothing. The installer that `create` and `add` requests reach is judged under `AutoMovieCliScaffold.create`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-commands-and-honest-refusal

All five members (`create`, `add`, `help`, `version`, `production`) now validate inputs, workspace files and non-directory targets before writing anything and name what was refused. See `IAutoMovieCreateCommand`, `IAutoMovieAddCommand`, `IAutoMovieHelpCommand`, `IAutoMovieVersionCommand` and `IAutoMovieProductionCommand`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#explicit-inputs-and-bounded-effects

All five members keep effects bounded to their target and leave no change for refused requests, including `add --force` into a file and `create --force` over a broken workspace file. See `IAutoMovieAddCommand` and `AutoMovieCliCommand.run`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-layouts

All five discriminants are parsed and dispatched through `AutoMovieCliCommand.run`, including `version` (`--version`, `-v`), refusals and stderr checks in src/command/AutoMovieCliCommand.test.ts and src/internal/command/runCliCommand.test.ts (verified on Windows, 91 tests passed across 23 non-example CLI test files).

- satisfied: true
