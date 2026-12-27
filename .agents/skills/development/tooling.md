# Tools and configuration

## Runtime

Keep Node 22.23.2 as the `engines.node` floor of every package and generated project.

Forbid direct runtime dependencies on WebAssembly in all packages.

## TypeScript configuration

Set `"types": ["*"]` in every tsconfig outside `website/`.

## Tooling

Use only the editor, git, search tools, TypeScript and repository scripts for repository work, and run shell commands only in PowerShell. Keep repository scripts in TypeScript, including bulk edits.

For profiling, judging HEAD, bisection and CI artifact comparisons, you may run an in-memory Node or TypeScript harness from standard input. Write no file.
