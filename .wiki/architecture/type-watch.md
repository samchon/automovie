# Type watch

Type errors are read from the repo-root `type.watch.log`, written by the one shared `pnpm test:types:watch` that the supervisor starts. Nobody runs `ttsc` in any form: no CLI call, no `--noEmit` build, no second watch, no `ttsx` prebuild that compiles types. CI is the gate.

## Reading the log

- The watch logs `rebuilding at <time>` when a pass starts, then each tsconfig's errors under a `ttsc: <path>\tsconfig.json` line.
- Read errors only from a pass that started after your edit.
- A pass reads each tsconfig's files when it reaches that tsconfig, so in a shared checkout it can report another worker's half-made edit. Before routing an error, check it against `git grep <name> HEAD`: the first pass's 8 engine errors (`IAutoMovieFlexedAbduction`, `prepareAbductionRange`, under `packages/motions` and `packages/recovery`) name symbols that no file at 006b88142e uses.
- The 0.39.5 watch builds the `@ttsc/lint` plugin with its `evidence` contributor, so lint diagnostics are expected in the log too; until a pass shows one, treat CI `build` and `test-build` as the lint gate.

## ttsc 0.39.5 (since e7f057f7e9)

The watch running since 2026-12-10 02:20 uses ttsc 0.39.5. Its first pass began at 02:20:40, spent its first minutes building the `typia` and `@ttsc/lint` source plugins (a cold Go cache), and wrote its last result at 03:01. Edits made after it started a second pass at 03:21:24 (`rebuilding at AM 3:21:24`), so 0.39.5 does start a new pass on a file change; ttsc 0.39.4 printed `project-input watch unavailable` instead. The first pass printed a `ttsc: <path>\tsconfig.json` line for four tsconfigs only, each followed by its errors, in path order (archetypes, ingest, motions, recovery); every other tsconfig printed nothing.

In that pass `@ttsc/lint` could not load `packages/ingest/lint.config.ts`: `ttsx: dependency build of config/tsconfig.json did not report authoritative emit provenance`. The archetypes, motions and recovery tsconfigs loaded the same `createLintConfig()` from `@automovie/config`, so the log carries no lint result for `packages/ingest`; CI is its lint gate.

## Memory

The check-serve pool grows 1.1 to 1.7 GB per tsconfig; `test/` alone takes about 5 GB. Free RAM fell to 0.23 GB at 23:22 on 2026-12-09 when private `ttsc` runs stacked beside the watch.

A pass can die of memory. The 03:21:24 pass of 2026-12-10 logged `watch error on ..\packages\interface\src: ttsc: failed to list compiler inputs: fatal error: runtime: cannot allocate memory` and a Go runtime stack (log last written 03:52:38). Its fourteen `plugin.exe` children held about 6.7 GB, and the machine had 1.6 GB of commit left. Such a pass gives no verdict on any edit: read the next pass that completes. The watch was restarted at 03:57:29 on a fresh log, and its first pass began at 03:57:32.

- Take a slot in `machine-lock.md` before any heavy run: workspace builds, capture sweeps, multi-package vitest runs, benchmarks.
- Start no heavy run while a pass is active.
