---
name: benchmark-campaign
description: Measures AutoMovie on real productions and traces observed failures to product or scaffold improvements.
---

# Benchmark campaign

Measure what AutoMovie delivers by running commissions in the [examples workspace](../project/SKILL.md#productions).

## Scaffold wiring

If `examples/` is missing, clone it at the AutoMovie root:

```powershell
git clone https://github.com/samchon/automovie-examples.git examples
```

Install this checkout's dependencies and run `pnpm --filter automovie prepare`. Check which SDK files the benchmark resolves. Run `pnpm run build` only if it needs emitted packages.

On a fresh checkout or after a scaffold change, refresh the workspace from the AutoMovie root:

```powershell
pnpm automovie create examples --workspace --name automovie-examples --force
```

To add missing scaffold files to a member, set `$member` to its path from `examples/` and run the checkout's CLI there instead of the examples wrapper:

```powershell
& ../node_modules/.bin/ttsx --no-plugins -P ../packages/cli/tsconfig.json `
  ../packages/cli/src/bin.ts add $member --force
```

To add a production, follow the workspace README.

### Members

Verify that the [refresh](../project/SKILL.md#what-a-production-owns) preserved existing SDK links and production files. Compare each selected member with the [starter manifest](../../../packages/cli/scaffold/production/package.json):

- `tsconfig.json` extends the workspace's `tsconfig.sdk.json`.
- `vite.config.ts` keeps `resolve: { dedupe: ["three"] }`, because a linked checkout resolves its own copy of Three.
- `devDependencies` declares `"@automovie/host": "catalog:automovie"`.
- The `automovie` catalog links for the host, exchange and each SDK dependency match this checkout and its manifest name.

Migrate obsolete imports, callers and dependencies to the public SDK of each [owning package](../project/SKILL.md#packages), and check the promised behavior through the production. Report migrations outside the commission's authority before running affected cases.

After all migrations, run `pnpm install` once in `examples/`, then `pnpm peers check`. Verify the lockfile's catalog and member links. In each selected member, check that `node -p "require.resolve('@automovie/host/executable')"` resolves to this checkout.

## Runs

Start one [director](../../../packages/cli/scaffold/instructions/.agents/skills/production/director.md) per production, from its directory, with the commission's run configuration. Films under one brief share that director. Send it the commission, user decisions and subagent requirements.

The run must allow workspace writes and subagent dispatch and must emit structured console events. Monitor it through handoff from those events.

Record the session ID from the startup event, the observed runtime settings and all other run facts only in the production's [run record](../../../packages/cli/scaffold/instructions/.agents/skills/production/sustained-runs.md#actual-state).

Relay the director's questions to the user. Return each answer by resuming the same session ID under the same workspace and tool rules.

## Findings

Record each run's task, expected result, SDK and scaffold revisions, and the observed artifact or console output. Compare runs on the same inputs and conditions.

Propose each lesson as a change to its rule's owner under [rule ownership](../prompting/structure.md#rule-ownership).

### Blocking defects

1. Pause the affected production step. Keep its reproducer and last valid output.
2. Trace the cause to the scaffold or [owning package](../project/SKILL.md#packages). Fix it there under [repair](../development/repair.md) and verify it through the failing production entry point.
3. When authorized, [merge](../pull-request/SKILL.md#merging) the fix.
4. Repeat [scaffold wiring](#scaffold-wiring) if shipped files changed.
5. Update and reinstall examples' dependencies. Restart the viewers this campaign started. Verify which commands and dependency revisions examples uses.
6. Repeat the failing case under the same conditions, then resume from the last valid output.
7. Report the original failure, the repair revision and the repeated result.
