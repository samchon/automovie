# Tools and configuration

## TypeScript configuration

Set `"types": ["*"]` in every tsconfig. The scaffold's production and workspace configs add `vite/client`. `website/` is exempt and keeps its own TypeScript version.

## Tooling

Use only the editor, git, search tools, TypeScript and repository scripts for repository work. Run shell commands only in PowerShell. Keep repository scripts in TypeScript, including bulk edits.

Ephemeral in-memory Node or TypeScript harnesses may run for profiling, judging a change on HEAD, bisecting and CI artifact comparison. Feed each through standard input and write no file.

The only native script exceptions are [inspect_blender.py](../../../test/src/e2e/export/inspect_blender.py) and [inspect_godot.gd](../../../test/src/e2e/export/inspect_godot.gd). Use the importer's own API only where TypeScript cannot observe the imported state directly. Limit each probe to loading the test asset, exercising it in memory and reporting JSON observations on standard output. Keep fixtures, direct invocation without a shell, comparisons, assertions and cleanup in the [TypeScript scenario](../../../test/src/e2e/export/test_e2e_export_native.ts).
