---
name: benchmark-campaign
description: Measures real productions and traces failures to product or scaffold improvements.
---

# Benchmark campaign

Run commissions in [automovie-examples](https://github.com/samchon/automovie-examples) at `examples/`.

## Scaffold wiring

Clone `examples/` at the AutoMovie root if absent. On fresh checkout or scaffold changes, run `pnpm --filter automovie prepare`, then refresh with this checkout's `pnpm automovie create examples --workspace --name automovie-examples --force`. Add missing scaffold files to members from `examples/` with this checkout's CLI, never the examples wrapper.

Align selected members with the current public SDK and the `packages/cli` starter manifest. Keep `resolve: { dedupe: ["three"] }` in each `vite.config.ts`. Report unauthorized migrations before running affected cases.

Then run `pnpm install` in `examples/` and check in each member that `node -p "require.resolve('@automovie/host/executable')"` resolves to this checkout.

## Runs

Start one director per production as its main agent from its directory with the commissioned run configuration. Films under one brief share a director. Allow workspace writes and subagent dispatch. Require structured console events and monitor them through handoff.

Record run facts, including session ID, only in the run record defined by the production's `production` skill. Relay director questions to the user and resume the same session with each answer.

## Findings

Record each run's task, expected result, SDK and scaffold revisions, and the observed artifact or console output. Compare runs on the same inputs and conditions.

Propose each lesson as a change to its [owning rule](../prompting/structure.md#rule-ownership).

Follow these steps for each blocking defect.

1. Pause the affected production step. Keep its reproducer and last valid output.
2. [Repair](../development/repair.md) the cause in the scaffold or its owning package and verify it through the failing production entry point.
3. When authorized, [merge](../pull-request/pull-requests.md#merging) the fix. Repeat [scaffold wiring](#scaffold-wiring) and restart the viewers this campaign started.
4. Repeat the failing case under the same conditions, then resume from the last valid output.
5. Report the original failure, the repair revision and the repeated result.
