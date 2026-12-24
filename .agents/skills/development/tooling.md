# Tools and configuration

## Runtime

Keep Node 22.23.2 as the `engines.node` floor of every package and generated project, because older Node 22 loaders can expose an unevaluated ES module in a mixed CommonJS and ES-module graph.

Give no package runtime a direct WebAssembly dependency. Transitive dependencies and development tools may use WebAssembly.

## TypeScript configuration

Set `"types": ["*"]` in every tsconfig outside `website/`.

## Tooling

Use only the editor, git, search tools, TypeScript and repository scripts for repository work, and run shell commands only in PowerShell. Keep repository scripts in TypeScript, including bulk edits. The only native exceptions are the two importer probes in [test/src/e2e/export](../../../test/src/e2e/export), which read imported state that TypeScript cannot observe. Their fixtures and assertions stay in the TypeScript scenarios that invoke them.

For profiling, judging a change on HEAD, bisecting and comparing CI artifacts, an in-memory Node or TypeScript harness may run. Feed it through standard input and write no file.
