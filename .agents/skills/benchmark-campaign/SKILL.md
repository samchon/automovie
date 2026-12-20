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

Install this checkout's dependencies and run `pnpm --filter automovie prepare`. Check which SDK files the benchmark resolves. Run `pnpm run build` only if it needs emitted packages. Follow the [local type-checking rules](../development/testing/SKILL.md#type-checking).

On a fresh checkout or after a scaffold change, refresh the workspace from the AutoMovie root. Preserve local choices, contracts and repairs in an existing production.

```powershell
pnpm automovie create examples --workspace --name automovie-examples --force
```

To add missing scaffold files to a member, set `$member` to `shorts/<name>` or `series/<name>`. Run the checkout's CLI from `examples/`. The examples wrapper also edits the member's `tsconfig.json` on `add`.

```powershell
& ../node_modules/.bin/ttsx --no-plugins -P ../packages/cli/tsconfig.json `
  ../packages/cli/src/bin.ts add $member --force
```

Verify that the [refresh](../project/SKILL.md#what-a-production-owns) preserved existing SDK links and production files. Compare each selected member with the [starter manifest](../../../packages/cli/scaffold/production/package.json). Report migrations outside the commission's authority before running affected cases.

- Match the `automovie` catalog links for the host, exchange and each SDK dependency to this checkout and its manifest name.
- Declare `"@automovie/host": "catalog:automovie"` in member `devDependencies`. Migrate obsolete imports, callers and dependencies to the installed public SDK for each [owning package](../project/SKILL.md#packages). Check the promised behavior through the production.
- Follow the [media exchange migration](../../../packages/cli/scaffold/instructions/.agents/skills/development/sdk.md#media-exchange) with `link:../packages/exchange` in the workspace catalog.

In `examples/`, run `pnpm install` once after all migrations, then `pnpm peers check`. Verify the lockfile's catalog and member links. In each selected member, check that `node -p "require.resolve('@automovie/host/executable')"` resolves to this checkout.

To add a production, follow the workspace README.

## Director process

- Start one [director](../../../packages/cli/scaffold/instructions/.agents/skills/production/director.md) per production, from its directory.
- Films under one brief share that director.
- Send it the commission, user decisions and subagent requirements.
- Use a runtime that can dispatch the required subagents.
- Write no log or result file; read each run's events from the console.

Use the commission's runtime settings. Run Codex by default. Read the session ID from the `thread.started` event.

```powershell
$brief | codex exec --sandbox workspace-write --enable multi_agent --json -
```

When the user selects Claude Code, set `$allowedTools` to the commission's approved tool rules, including agent dispatch and its verification commands.

```powershell
$sessionId = [guid]::NewGuid().ToString()
$brief | claude -p --permission-mode acceptEdits --allowedTools @allowedTools --session-id $sessionId --verbose --output-format stream-json
```

## Monitoring and resumption

Record the session ID and observed runtime settings in the [run record](../../../packages/cli/scaffold/instructions/.agents/skills/production/sustained-runs.md#actual-state). Relay the director's questions to the user and return each answer to the same session. Monitor the run through handoff.

```powershell
# Codex
$answer | codex exec --sandbox workspace-write resume --enable multi_agent --json $sessionId -
# Claude Code
$answer | claude -p --permission-mode acceptEdits --allowedTools @allowedTools --resume $sessionId --verbose --output-format stream-json
```

## Findings and improvements

Record each run's task, expected result, SDK and scaffold revisions, and the observed artifact or console output. Compare runs on the same inputs and conditions.

Record each lesson at the [owner](../prompting/structure.md#rule-ownership) of the rule it changes.

### Blocking defects

1. Pause the affected production step and continue independent work.
2. Keep the step's reproducer and last valid output.
3. Trace the cause to the scaffold or [owning package](../project/SKILL.md#packages).
   - For a broken viewer or capture, first [restore the instrument](../visual-debugging/capture.md#restoring-the-instrument).
4. Repair the product and verify it through the failing production entry point.
5. With an authorized patch release, [merge](../pull-request/SKILL.md) and publish the fix.
6. Repeat [scaffold wiring](#scaffold-wiring) if shipped files changed.
7. Update and reinstall examples' dependencies; restart any running viewer.
8. Verify which commands and dependency revisions examples uses.
9. Repeat the failing case under the same conditions.
10. Resume from the last valid output.
11. Report the original failure, the repair revision and the repeated result.
