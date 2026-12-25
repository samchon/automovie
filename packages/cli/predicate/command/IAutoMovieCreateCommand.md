# src/command/IAutoMovieCreateCommand.ts#IAutoMovieCreateCommand

## @evidence .agents/skills/contracts/clauses.md#complete-scaffold-and-resolving-instructions

The request selects a production or a workspace root and nothing else about the files (src/internal/scaffold/runCreate.ts:18-27). Both layouts' instruction links are tested in src/scaffold/AutoMovieCliScaffold.test.ts, which CI `unit (rest)` job 160235514070 on `0c3c9c9833` passed. The two instruction pages changed since add no link.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-commands-and-honest-refusal

Broken. With `force` over an existing `pnpm-workspace.yaml` that is not valid YAML, the installation writes every other file and then fails with a parser message that names no file. Reproduced: `create . --force` over `catalogs: [` exited 1 after leaving twelve new entries (src/internal/scaffold/writeScaffold.ts:46-68, src/internal/scaffold/completeScaffoldWorkspace.ts:29). Repair: validate the existing workspace file before the first write and name it in the error.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#explicit-inputs-and-bounded-effects

The request carries every choice: the target, the layout, `force` and the name. Without `force` a nonempty target is refused before any write (src/internal/scaffold/writeScaffold.ts:32-39), and writes stay below the target. src/internal/command/runCliCommand.test.ts and writeScaffold.test.ts assert the refusal. The late failure above is judged under the refusal clause.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-layouts

src/internal/scaffold/readScaffoldArguments.test.ts varies option order, `--workspace`, `--force` and `--name`; runCliCommand.test.ts creates a production with a typed name and a workspace at `.`; scripts/e2e-template.ts creates both from the packed launcher. CI job 160235514070 and `e2e` run 51829696225 on `0c3c9c9833` passed, on Linux only. No test covers a damaged workspace file under `force`; the repair above needs one.

- satisfied: false
