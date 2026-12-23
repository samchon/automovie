# CLI

`automovie` installs the scaffold, prints its version and forwards production commands. The production's `@automovie/host` runs those commands. Follow the [package boundaries](../../.agents/skills/project/SKILL.md#packages).

| Task | Skill |
| --- | --- |
| Generate, install or reinstall a production or workspace | [Scaffold](.agents/skills/scaffold/SKILL.md) |
| Decide where a rule for productions lives and keep installed guidance resolvable | [Installed guidance](.agents/skills/guidance/SKILL.md) |
| Route a command to the launcher or the production's host | [Launcher](.agents/skills/launcher/SKILL.md) |
| Check installed trees, reinstalls and the installed launcher | [Verification](.agents/skills/verification/SKILL.md) |

## Commands

Declare a production command only in the host's [command table](../host/src/internal/command/HOST_COMMANDS.ts). Name no production command, option or default in this package.

## Shipped files

Edit the shipped `AGENTS.md` and skills, written for production agents, in `scaffold/instructions/`. Edit starter files in `scaffold/production/` or `scaffold/workspace/`. `build/prepare.ts` builds the published `generated/` from `scaffold/`, the root skills and `pnpm-workspace.yaml`, so edit those sources, never `generated/`.

Write shipped text, including root skill pages the scaffold copies, under [scaffold prompting](../../.agents/skills/scaffold-prompting/SKILL.md), with its `$` placeholders and prepare check. Name a shipped root ignore file `_gitignore`; the installer writes it as `.gitignore`. Declare SDK dependencies with `catalog:automovie` and third-party dependencies with default `catalog:` so `build/prepare.ts` maps their ranges from `pnpm-workspace.yaml`.

Follow [production ownership](../../.agents/skills/project/SKILL.md#what-a-production-owns) for updates, configuration and starter files.

## Verify

Use `pnpm automovie <command>` at the root to invoke the source launcher. Run affected units under the [local run rules](../../.agents/skills/development/testing/running.md#local-runs), including `AutoMovieCliScaffold.test.ts` for both scaffold layouts. Verify the installed launcher and production in the [CI host job](../../.agents/skills/development/testing/running.md#ci).
