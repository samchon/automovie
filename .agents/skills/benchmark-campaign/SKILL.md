---
name: benchmark-campaign
description: Measures real productions and traces failures to product or scaffold improvements.
---

# Benchmark campaign

Use [automovie-examples](https://github.com/samchon/automovie-examples) at `examples/` for commissioned productions. For planning or inspection alone, read existing inputs and results without setup, execution or repairs. Observe the [development host limits](../optimization/measurement.md#find-the-cause).

## Scaffold wiring

Inspect the existing workspace, selected members and local changes first, identifying missing setup and incompatible SDK or starter versions. Report required changes outside the assignment, leave affected cases pending and preserve unrelated members and user edits.

For authorized setup, clone the examples repository into `examples/` at the AutoMovie root if absent. During [implementation](../development/workflow.md), migrate only the selected members within the user's migration scope to match the public SDK and `packages/cli` starter manifest, preserving `resolve: { dedupe: ["three"] }` in each `vite.config.ts` to share Three prototypes with linked SDK packages.

During verification, run only the applicable setup steps covered by the commission.

1. On a fresh checkout or after scaffold changes, run `pnpm --filter automovie prepare` to rebuild the generated inputs. Run `pnpm automovie create examples --workspace --name automovie-examples --force` only when authorized to [reinstall](../../../packages/cli/.agents/skills/scaffold/installation.md#reinstall) the workspace, including replacements or removals.
2. From `examples/`, add missing scaffold files to selected members with this checkout's CLI to complete the selected member trees. Never use the examples wrapper.
3. For an authorized installation, run `pnpm install` in `examples/` and verify in each selected member that `node -p "require.resolve('@automovie/host/executable')"` resolves to this checkout. Check the installed trees under the [installation checks](../../../packages/cli/.agents/skills/scaffold/verification.md).

## Runs

Run each commissioned production from its directory under the requested run configuration, limiting writes to the authorized workspace and outputs.

When the user delegates direction to subagents, assign one director per production within the authorized headcount, sharing one director for films under one brief. As director, dispatch agents only with [explicit authority](../multi-agent/every-role.md) within the user's allocation.

Require structured console events and monitor them through handoff.

Keep each run's facts only in the [run record](../../../packages/cli/scaffold/instructions/.agents/skills/production/director.md#actual-state) defined by the production's installed `production` skill, including session ID, task, expected result, SDK and scaffold revisions, and observed artifact or console output.

Have the supervisor relay director questions to the user and route each answer to the current director. [Resume the same session](../multi-agent/supervisor.md#agents) only while its director remains assigned and eligible.

## Findings

Compare runs on the same inputs and conditions.

Report each lesson to its [owner](../prompting/structure.md#rule-ownership). Propose instruction changes only when a rule is missing or incorrect.

For each blocker, pause the affected step, preserve the reproducer and last valid output, and continue independent cases. Report all findings before repairs; for measurement alone, hand off findings without editing the product or scaffold.

For authorized repairs, [correct the causes](../development/repair.md) together at their owners. During verification, repeat the applicable installation steps, restart only viewers this campaign started and rerun the full affected scope through the original production entry points under the same conditions. Report the original failures, repair revision and repeated results, then resume from the last valid output. [Merge](../pull-request/pull-requests.md#merging) only when authorized.
