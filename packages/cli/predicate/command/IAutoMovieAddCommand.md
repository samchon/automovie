# src/command/IAutoMovieAddCommand.ts#IAutoMovieAddCommand

## @evidence .agents/skills/contracts/clauses.md#complete-scaffold-and-resolving-instructions

The request writes one workspace member, which reads the root's skills from its own depth. src/internal/scaffold/runAdd.test.ts resolves that link for folders one and four levels deep, and keeps an existing member's name and files. CI `unit (rest)` job 160235514070 on `0c3c9c9833` passed it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-commands-and-honest-refusal

Outside folders, nonportable names, excluded folders, taken or refused package names, standalone productions without a `packages` list and damaged `pnpm-workspace.yaml` files are all refused before any write, naming the refused path or workspace file (src/internal/scaffold/runAdd.ts:19-50, readMemberPath.ts, selectMemberPattern.ts, choosePackageName.ts).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#explicit-inputs-and-bounded-effects

`writeScaffold` checks the target path with `statSync` before calling `completeWorkspaceFile`, refusing an existing non-directory target with and without `force` so `pnpm-workspace.yaml` stays unchanged (src/internal/scaffold/writeScaffold.ts:30-38).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-layouts

src/internal/scaffold/runAdd.test.ts and src/command/AutoMovieCliCommand.test.ts vary Korean folder names, depths, taken names, excluded folders, `add --force` targeting a regular file, `add` inside a standalone production and damaged `pnpm-workspace.yaml` files; readScaffoldArguments.test.ts and runCliCommand.test.ts parse and dispatch the request; scripts/e2e-template.ts adds a member from the packed launcher. Verified on Windows across all 23 non-example CLI test files (91 tests passed), and prior CI job 160235514070 and `e2e` run 51829696225 passed on Linux.

- satisfied: true
