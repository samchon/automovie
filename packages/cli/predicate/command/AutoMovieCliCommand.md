# src/command/AutoMovieCliCommand.ts#AutoMovieCliCommand.readArguments

## @evidence .agents/skills/contracts/clauses.md#complete-scaffold-and-resolving-instructions

`readArguments` returns a request and writes nothing, so it cannot damage or omit an installed file.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-commands-and-honest-refusal

The result depends on the tokens alone (src/internal/command/readCliArguments.ts:12-20). A help or version flag beside another token throws by name, `create` and `add` use Node's strict `parseArgs` and refuse unknown options, a missing value and any count but one folder (src/internal/scaffold/readScaffoldArguments.ts:15-56), and every other first token is kept whole and in order for the host.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#explicit-inputs-and-bounded-effects

The function reads only its argument, copies the token list it forwards, touches no file and loads only `node:util` beside the launcher's own modules.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-layouts

src/internal/command/readCliArguments.test.ts varies help forms, unknown commands, a folder name in Korean and repeated options, and refuses standalone flags beside other tokens; src/internal/scaffold/readScaffoldArguments.test.ts varies option order, `--` and each refusal. The public function forwards unchanged, and scripts/e2e-template.ts calls it on the packed launcher. CI `unit (rest)` job 160235514070 on `0c3c9c9833` passed all 27 test files (106 tests) of this package, and the `e2e` run 51829696225 on the same commit passed. The `src` of the public units is unchanged since.

- satisfied: true

# src/command/AutoMovieCliCommand.ts#AutoMovieCliCommand.run

## @evidence .agents/skills/contracts/clauses.md#complete-scaffold-and-resolving-instructions

`create` and `add` write exactly the files of `AutoMovieCliScaffold.create` (src/internal/scaffold/writeScaffold.ts:40-68). src/internal/command/runCliCommand.test.ts compares the written file set and `package.json` with it, and writeScaffold.test.ts compares every file's text and shows that changed and project files survive `--force`. CI `unit (rest)` job 160235514070 on `0c3c9c9833` passed them.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-commands-and-honest-refusal

`writeScaffold` validates any existing target `pnpm-workspace.yaml` before writing instructions or project files and names the file on parse or mapping errors (src/internal/scaffold/writeScaffold.ts:39-47, completeWorkspaceFile.ts:24-39). `runAdd` parses `pnpm-workspace.yaml` naming the file on failure and refuses a root whose `pnpm-workspace.yaml` declares no `packages` list, such as a standalone production (src/internal/scaffold/runAdd.ts:19-50).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#explicit-inputs-and-bounded-effects

`writeScaffold` checks the target path with `statSync` before calling `createScaffold`, `completeWorkspaceFile` or `installInstructions`, refusing an existing non-directory target with and without `--force` and naming it before modifying `pnpm-workspace.yaml` or writing any file (src/internal/scaffold/writeScaffold.ts:30-38). The launcher loads scaffold and host modules only when their command runs (src/internal/command/runCliCommand.ts:46-77), looks up the host from the production's own `node_modules`, and completes `pnpm-workspace.yaml` atomically by rename.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-layouts

src/command/AutoMovieCliCommand.test.ts exercises `AutoMovieCliCommand.run` on `--version` / `-v` against `package.json`, refused arguments and package names with stderr checks, `create --force` over a broken `pnpm-workspace.yaml`, `add --force` into a regular file and `add` inside a standalone production. src/internal/command/runCliCommand.test.ts, loadProductionHost.test.ts, writeScaffold.test.ts and runAdd.test.ts cover creation, workspace members, host isolation and forwarding; scripts/e2e-template.ts runs `create` and `add` from the packed launcher. Verified on Windows across all 23 non-example CLI test files (91 tests passed), and prior CI `unit (rest)` job 160235514070 and `e2e` run 51829696225 passed on Linux.

- satisfied: true
