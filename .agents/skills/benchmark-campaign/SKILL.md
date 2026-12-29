---
name: benchmark-campaign
description: Measures real productions and traces failures to product or scaffold improvements.
---

# Benchmark campaign

Run commissions in [automovie-examples](https://github.com/samchon/automovie-examples) at `examples/`.

## Scaffold wiring

1. Clone the examples repository into `examples/` at the AutoMovie root if absent.
2. On a fresh checkout or after scaffold changes, run `pnpm --filter automovie prepare`, then `pnpm automovie create examples --workspace --name automovie-examples --force` from the AutoMovie root.
3. From `examples/`, add missing scaffold files to members with this checkout's CLI. Never use the examples wrapper.
4. Align selected members with the current public SDK and the `packages/cli` starter manifest. Keep `resolve: { dedupe: ["three"] }` in each `vite.config.ts`. Report unauthorized migrations before running affected cases.
5. Run `pnpm install` in `examples/`. In each member, verify that `node -p "require.resolve('@automovie/host/executable')"` resolves to this checkout.

## Runs

Direct each production from its directory under the commissioned run configuration with workspace writes enabled.

Work alone unless the user explicitly orders subagents. With that authorization, start one director per production as its main agent and enable subagent dispatch. Films under one brief share a director.

Require structured console events and monitor them through handoff.

Keep each run's facts only in the [run record](../../../packages/cli/scaffold/instructions/.agents/skills/production/director.md#actual-state) defined by the production's installed `production` skill. Include the session ID, task, expected result, SDK and scaffold revisions, and observed artifact or console output.

Relay director questions to the user and resume the same session with each answer.

## Findings

Compare runs on the same inputs and conditions.

Propose each lesson as a change to its [owning rule](../prompting/structure.md#rule-ownership).

Follow these steps for each blocking defect.

1. Pause the affected production step. Keep its reproducer and last valid output.
2. [Repair](../development/repair.md) the cause in the scaffold or its owning package and verify it through the failing production entry point.
3. When authorized, [merge](../pull-request/pull-requests.md#merging) the fix. Repeat [scaffold wiring](#scaffold-wiring) and restart the viewers this campaign started.
4. Repeat the failing case under the same conditions, then resume from the last valid output.
5. Report the original failure, the repair revision and the repeated result.
