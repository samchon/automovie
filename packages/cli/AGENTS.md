# CLI

`automovie` installs the scaffold, prints help and version information and launches production commands. The production's `@automovie/host` runs those commands. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

| Task | Skill |
| --- | --- |
| Generate, install or reinstall a production or workspace | [Scaffold](.agents/skills/scaffold/SKILL.md) |
| Decide where a rule for productions lives and keep installed guidance resolvable | [Installed guidance](.agents/skills/guidance/SKILL.md) |
| Route a command to the launcher or the production's host | [Launcher](.agents/skills/launcher/SKILL.md) |
| Check installed trees, reinstalls and the installed launcher | [Verification](.agents/skills/verification/SKILL.md) |

## Commands

Keep `IAutoMovieCommand`, `AutoMovieCliCommand.readArguments`, its JSDoc and [help](src/internal/command/CLI_USAGE.ts) in sync with [host dispatch](../host/src/internal/command/runHostCommand.ts).

Test aliases such as `check --preflight` in both the [argument parser](src/internal/command/readCliArguments.test.ts) and the [host executable](../host/src/executable/run.test.ts).

Keep `src/bin.ts` unconditional so `ttsx` executes it. Set `process.exitCode` from the returned status to let output drain.

## Shipped files

Edit the shipped `AGENTS.md` and skills, written for production agents, in `scaffold/instructions/`. Edit starter files in `scaffold/production/` or `scaffold/workspace/`. `build/prepare.ts` builds the published `generated/` from `scaffold/`, the root skills and `pnpm-workspace.yaml`, so edit those sources, never `generated/`.

Follow [scaffold prompting](../../.agents/skills/scaffold-prompting/SKILL.md) for `$` placeholders. Name a shipped root ignore file `_gitignore`; the installer writes it as `.gitignore`. Declare SDK dependencies with `catalog:automovie` and third-party dependencies with default `catalog:` so `build/prepare.ts` maps their ranges from `pnpm-workspace.yaml` without leaking internal catalog names.

Follow [production ownership](../../.agents/skills/project/SKILL.md#what-a-production-owns) for updates, configuration and starter files.

## Verify

Run `pnpm --filter automovie prepare` after a scaffold or shared-skill change.

Use `pnpm automovie <command>` at the root to invoke the source launcher. Run `pnpm --filter automovie test <path>` for affected units. Check both scaffold layouts with `pnpm --filter automovie test AutoMovieCliScaffold.test.ts`. Verify the installed launcher and production in the [CI host job](../../.agents/skills/development/testing/running.md#ci).
