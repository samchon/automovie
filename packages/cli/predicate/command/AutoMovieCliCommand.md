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

Broken in two places, both reproduced on this source.

1. `create <dir> --force` over a `pnpm-workspace.yaml` that is not valid YAML writes the instructions and project files first and only then reads the workspace file (src/internal/scaffold/writeScaffold.ts:46-68, the read at line 60), so it exits 1 with a half installation. The message is the YAML parser's and names no file (src/internal/scaffold/completeScaffoldWorkspace.ts:29; `add` has the same at src/internal/scaffold/runAdd.ts:26-28). Repair: parse and validate an existing workspace file before the first write and name the file in the error.
2. `add` accepts any folder that has a `pnpm-workspace.yaml` (src/internal/scaffold/runAdd.ts:21-24), including a standalone production, which `create` also gives one. There it exits 0 and turns the production into a workspace by adding `packages`. Repair: refuse a root that is a standalone production, or say in the help and report that `add` converts it.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#explicit-inputs-and-bounded-effects

Broken, reproduced on this source. `add notes.txt --force`, where `notes.txt` is a file, completes the workspace file before anything checks that the target is a folder (src/internal/scaffold/writeScaffold.ts:41-45, the check at line 32 is skipped under `--force`), then fails at the `mkdirSync` of line 65 with a raw `EEXIST`. The workspace now lists `notes.txt` as a member that does not exist. Repair: refuse a target that exists and is not a folder before `completeWorkspaceFile`, with and without `--force`, and name it.

The rest holds: the launcher loads the scaffold and host modules only when their command runs (src/internal/command/runCliCommand.ts:46-77), looks up the host from the production's own `node_modules`, and completes the workspace file by a rename that keeps a concurrent edit.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-layouts

Unproven in part. src/internal/command/runCliCommand.test.ts exercises `create`, a refused nonempty target, a workspace with a member, a missing host and a forwarding host; loadProductionHost.test.ts varies host releases, and scripts/e2e-template.ts runs `create` and `add` from the packed launcher. CI `unit (rest)` job 160235514070 and `e2e` run 51829696225 on `0c3c9c9833` passed, on Linux only. No test runs `--version` through `run` (src/internal/command/runCliCommand.ts:58-61), a rejected argument or name, or reads any stderr text; no test adds into a file or over a broken workspace file. Windows is unverified. Repair: add `run` cases for the version output, a refused argument with its message and exit code, and the two failures above.

- satisfied: false
