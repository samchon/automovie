# Tools and configuration

## Runtime

Keep Node 22.23.2 as the `engines.node` floor of every package and generated project.

Give no package runtime a direct WebAssembly dependency.

## TypeScript configuration

Set `"types": ["*"]` in every tsconfig outside `website/`.

## Tooling

Use only the editor, git, search tools, TypeScript and repository scripts for repository work, and run shell commands only in PowerShell. Keep repository scripts in TypeScript, including bulk edits. The only native exceptions are the two importer probes in [test/src/e2e/export](../../../test/src/e2e/export).

For profiling, judging a change on HEAD, bisecting and comparing CI artifacts, an in-memory Node or TypeScript harness may run. Feed it through standard input and write no file.
