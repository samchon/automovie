# src/command/IAutoMovieCommand.ts#IAutoMovieCommand

## @evidence .agents/skills/contracts/clauses.md#complete-scaffold-and-resolving-instructions

The union is a parsed request and writes nothing. The installer that `create` and `add` requests reach is judged under `AutoMovieCliScaffold.create`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-commands-and-honest-refusal

Broken for two of its members: `IAutoMovieCreateCommand` and `IAutoMovieAddCommand` are executed with inputs refused late or not at all. See those units.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#explicit-inputs-and-bounded-effects

Broken for one member: executing `IAutoMovieAddCommand` can change the workspace file and then fail. See that unit.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-layouts

The five discriminants are each produced by the parser and dispatched by `run`, but the dispatch of `version` is never exercised (src/internal/command/runCliCommand.ts:58-61). See `IAutoMovieVersionCommand`.

- satisfied: false
