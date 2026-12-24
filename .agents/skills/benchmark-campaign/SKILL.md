---
name: benchmark-campaign
description: Measures AutoMovie on real productions and traces observed failures to product or scaffold improvements.
---

# Benchmark campaign

Measure what AutoMovie delivers by running commissions in [automovie-examples](https://github.com/samchon/automovie-examples), the workspace that holds the productions. Its local checkout, `examples/`, keeps an independent pnpm workspace and links this repository's packages by relative path.

## Scaffold wiring

Clone a missing `examples/` at the AutoMovie root. On a fresh checkout or after a scaffold change, run `pnpm --filter automovie prepare` and refresh the workspace with this checkout's launcher, `pnpm automovie create examples --workspace --name automovie-examples --force`. Add missing scaffold files to a member with this checkout's CLI, run in `examples/`, never with the examples wrapper.

Bring each selected member in line with the [starter manifest](../../../packages/cli/scaffold/production/package.json) and the current public SDK. Keep `resolve: { dedupe: ["three"] }` in its `vite.config.ts`, because a linked checkout resolves its own copy of Three. Report migrations outside the commission's authority before running affected cases.

Then run `pnpm install` in `examples/` and check in each member that `node -p "require.resolve('@automovie/host/executable')"` resolves to this checkout.

## Runs

Start one [director](../../../packages/cli/scaffold/instructions/.agents/skills/production/director.md) per production, from its directory, with the commission's run configuration. The run must allow workspace writes and subagent dispatch and must emit structured console events. Monitor it through handoff from those events.

Record run facts, the session ID included, only in the production's [run record](../../../packages/cli/scaffold/instructions/.agents/skills/production/sustained-runs.md#actual-state). Relay the director's questions to the user, and return each answer by resuming the same session.

## Findings

Record each run's task, expected result, SDK and scaffold revisions, and the observed artifact or console output. Compare runs on the same inputs and conditions.

Propose each lesson as a change to its rule's owner under [rule ownership](../prompting/structure.md#rule-ownership).

For a blocking defect:

1. Pause the affected production step. Keep its reproducer and last valid output.
2. [Repair](../development/repair.md) the cause in the scaffold or its owning package and verify it through the failing production entry point.
3. When authorized, [merge](../pull-request/SKILL.md#merging) the fix. Repeat [scaffold wiring](#scaffold-wiring) and restart the viewers this campaign started.
4. Repeat the failing case under the same conditions, then resume from the last valid output.
5. Report the original failure, the repair revision and the repeated result.
