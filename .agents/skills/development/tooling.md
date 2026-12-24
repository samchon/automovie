# Tools and configuration

## Runtime

Keep Node 22.23.2 as the `engines.node` floor of every package and generated project, because older Node 22 loaders can expose an unevaluated ES module in a mixed CommonJS and ES-module graph.

## TypeScript configuration

Set `"types": ["*"]` in every tsconfig outside `website/`.

## Tooling

Use only the editor, git, search tools, TypeScript and repository scripts for repository work. Run shell commands only in PowerShell. Keep repository scripts in TypeScript, including bulk edits.

Ephemeral in-memory Node or TypeScript harnesses may run for profiling, judging a change on HEAD, bisecting and CI artifact comparison. Feed each through standard input and write no file.

The only native script exceptions are the two importer probes in [test/src/e2e/export](../../../test/src/e2e/export), for imported state that TypeScript cannot observe directly. Limit each to loading the test asset, exercising it in memory and reporting JSON observations on standard output. Keep fixtures and assertions in the TypeScript scenario that invokes it without a shell.
