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

Build this checkout, which examples links: install its dependencies and run `pnpm run build`.

On a fresh checkout or after a scaffold change, update examples under [scaffold distribution](../development/validation.md#scaffold-distribution):

1. Generate comparison projects at unused paths from the AutoMovie root:
   ```powershell
   pnpm automovie create $unusedDirectory --workspace --name automovie-examples
   # Only when existing productions need updating:
   pnpm automovie create $unusedProduction --name scaffold-comparison
   ```
2. Merge them into `examples/`, keeping the links into this checkout:
   - `AGENTS.md` and `.agents/skills/` at the workspace root;
   - the dependency catalogs, updating only incompatible shared pins;
   - each production's `vite.config.ts` and `package.json` scripts;
   - each production's `src/executable/check.ts`.
3. Keep local changes, authored source, settings and catalog choices.
4. Run `pnpm install` and `pnpm peers check` in `examples/`.

To add a production, follow the workspace README. The CLI fills missing catalog entries and leaves existing pins in place.

## Director process

- Start one [director](../../../packages/template/scaffold/instructions/.agents/skills/production/director.md) per production, from its directory.
- Films under one brief share that director.
- Send it the commission, user decisions and worker requirements.
- Use a runtime that can dispatch the required workers.
- Use fresh `$result` and `$log` paths for each invocation.

By default run Codex, with `$model` and `$effort` from the commission or [Codex settings](codex-run.json). The `thread.started` event gives the session ID.

```powershell
$brief | codex exec --sandbox workspace-write --enable multi_agent -m $model -c "model_reasoning_effort=$effort" --json -o $result - > $log
```

When the user selects Claude Code, use their model and effort. Set `$allowedTools` to the commission's approved tool rules, including agent dispatch and its verification commands.

```powershell
$sessionId = [guid]::NewGuid().ToString()
$brief | claude -p --permission-mode acceptEdits --allowedTools @allowedTools --model $model --effort $effort --session-id $sessionId --verbose --output-format stream-json > $log
```

## Monitoring and resumption

Record the session ID and observed runtime settings in the [run record](../../../packages/template/scaffold/instructions/.agents/skills/production/sustained-runs.md#actual-state). Relay the director's questions to the user, return each answer to the same session, and monitor through handoff.

```powershell
# Codex
$answer | codex exec --sandbox workspace-write resume --enable multi_agent -m $model -c "model_reasoning_effort=$effort" --json -o $result $sessionId - > $log
# Claude Code
$answer | claude -p --permission-mode acceptEdits --allowedTools @allowedTools --model $model --effort $effort --resume $sessionId --verbose --output-format stream-json > $log
```

## Findings and improvements

Record each run's task, expected result, SDK and scaffold revisions, and the observed artifact or log. Compare runs on the same inputs and conditions. Record each lesson at the [owner](../prompting/structure.md#rule-ownership) of the rule it changes.

### Blocking defects

1. Pause the affected production step and continue independent work.
2. Keep the step's reproducer and last valid output.
3. Trace the cause to the scaffold or [owning package](../project/SKILL.md#packages).
   - For a broken viewer or capture, first [restore the instrument](../visual-debugging/capture.md#restoring-the-instrument).
4. Repair the product and verify it through the failing production entry point.
5. With an authorized patch release, [merge](../pull-request/SKILL.md) and publish the fix.
6. Repeat [scaffold wiring](#scaffold-wiring) if shipped files changed.
7. Update and reinstall examples' dependencies; restart any running viewer.
8. Verify the commands and dependency revisions examples actually uses.
9. Repeat the failing case under the same conditions.
10. Resume from the last valid output.
11. Report the original failure, the repair revision and the repeated result.
