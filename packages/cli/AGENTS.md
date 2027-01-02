# CLI

AutoMovie is an animator. Ship [production instructions](.agents/skills/guidance/placement.md) that teach authors to time curves, reach targets, attach moving parts and inspect playback from any instant.

Limit `automovie` to installing the scaffold, printing its version and launcher help, and forwarding production commands to the production's `@automovie/host`. Keep production command names, options and defaults out of `src/`.

Follow the [runtime import rules](../../.agents/skills/development/implementation.md#determinism). Keep the launcher's dependencies usable without a production install.

| Skill | Use when |
| --- | --- |
| [Launcher](.agents/skills/launcher/SKILL.md) | Dispatch commands, resolve the host or report errors |
| [Scaffold](.agents/skills/scaffold/SKILL.md) | Edit the scaffold or install, reinstall or verify a production or workspace |
| [Installed guidance](.agents/skills/guidance/SKILL.md) | Choose the authoring location and link instructions shipped under [scaffold prompting](../../.agents/skills/scaffold-prompting/SKILL.md) |
