# src/command/IAutoMovieCreateCommand.ts#IAutoMovieCreateCommand

## @evidence .agents/skills/contracts/clauses.md#complete-scaffold-and-resolving-instructions

The request selects a production or a workspace root and nothing else about the files (src/internal/scaffold/runCreate.ts:18-27). Both layouts' instruction links are tested in src/scaffold/AutoMovieCliScaffold.test.ts, which CI `unit (rest)` job 160235514070 on `0c3c9c9833` passed. The two instruction pages changed since add no link.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-commands-and-honest-refusal

With `force` over an existing `pnpm-workspace.yaml`, `writeScaffold` validates the workspace file before writing any instructions or project files and names the file in the error when parsing or mapping validation fails (src/internal/scaffold/writeScaffold.ts:39-47, 134-150).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#explicit-inputs-and-bounded-effects

The request carries every choice: the target, the layout, `force` and the name. Without `force` a nonempty target is refused before any write (src/internal/scaffold/writeScaffold.ts:30-38), non-directory targets are refused with and without `force`, and writes stay below the target.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-layouts

src/internal/scaffold/readScaffoldArguments.test.ts, runCliCommand.test.ts, writeScaffold.test.ts and src/command/AutoMovieCliCommand.test.ts cover option order, `--workspace`, `--force`, `--name`, nonempty targets, non-directory targets and damaged `pnpm-workspace.yaml` files under `force`; scripts/e2e-template.ts creates both layouts from the packed launcher. Verified on Windows (23 non-example CLI test files, 91 tests passed), and prior CI job 160235514070 and `e2e` run 51829696225 passed on Linux.

- satisfied: true
