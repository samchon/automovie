# Tools and configuration

## Runtime

Keep Node 22.23.2 as the `engines.node` floor of every package and generated project.

Forbid direct runtime dependencies on WebAssembly in all packages.

## Workspace configuration

For any change to `pnpm-workspace.yaml`, including catalog edits, follow the [scaffold installation checks](../../../packages/cli/.agents/skills/scaffold/verification.md) during the [verification round](workflow.md#rounds).

## TypeScript configuration

Set `"types": ["*"]` in every tsconfig outside `website/`.

## Tooling

Use only the editor, git, search tools, TypeScript and repository scripts for repository work, and run shell commands only in PowerShell. Keep repository scripts in TypeScript, including bulk edits.

For judging HEAD, bisection and CI artifact comparisons during [verification](workflow.md#rounds), you may run an in-memory Node or TypeScript harness from standard input. Write no file.
