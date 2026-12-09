# Type watch

Type errors are read from `/type.watch.log`, written by the shared ttsc watch. Nobody runs `ttsc`.

## Defect

The watch does not start a new pass when a file changes. Evidence: both instances log `project-input watch unavailable on ..`, no watch-error line follows, and touching a file produced no pass.

A dedicated subagent fixes this in the ttsc repository.

## Protocol until the fix

- A pass completes once per watch restart and takes about 13 minutes. The supervisor restarts the watch at checkpoints and announces each restart.
- A worker verifies its edit with a targeted vitest run and the latest completed pass. CI is the gate.
- Read `type.watch.log` for errors only from a pass that started after your edit.

## Memory

The check-serve pool grows 1.1 to 1.7 GB per tsconfig; `test/` alone takes about 5 GB. Free RAM fell to 0.23 GB at 23:22 on 2026-12-09.

- Start no heavy run while a rebuild pass is active: workspace builds, capture sweeps, multi-package vitest runs, benchmarks.
- Take a slot in `machine-lock.md` before any heavy run.

## No private type checks (user order, 2026-12-09)

A worker never runs `ttsc` in any form: no CLI call, no `--noEmit` build, no other side channel that compiles types. Type signals come only from the shared watch log and CI.

- A private invocation spawns its own check-serve pool of about 1.1 to 1.7 GB per tsconfig. That is how free RAM reached 0.23 GB.
- `ttsx` and its `runtimeDependencyPrebuild` cost the same memory as `ttsc`. Take a slot in `machine-lock.md` first, and never run it during an active pass.

## Checkpoint cycle (supervisor protocol)

The watch runs in cycles so that memory is free for heavy work between passes:

1. The supervisor restarts the watch and announces it.
2. The pass completes (about 13 minutes) and the log is current.
3. The supervisor kills the watch. This frees about 13 to 17 GB.
4. Heavy work (workspace builds, capture sweeps, multi-package vitest, benchmarks) runs in that window, under a `machine-lock.md` slot.
5. The supervisor announces the next restart, and the cycle repeats.

Evidence for ending the watch after a pass: the check-serve pool never shrinks once a pass finishes. An idle watch held 13.5 GB, so keeping it alive between passes costs memory and gives no signal, because it starts no pass on a file change (see Defect).
