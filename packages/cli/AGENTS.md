# CLI

`automovie` installs the scaffold, prints its version and forwards production commands to the production's `@automovie/host`. Keep production command names, options and defaults out of `src/`.

Only the CLI, Host and Evidence may import `node:` modules in shipped source. Unpublished scripts in any package may use them.

| Skill | Use when |
| --- | --- |
| [Launcher](.agents/skills/launcher/SKILL.md) | Dispatch commands, resolve the host or report errors |
| [Scaffold](.agents/skills/scaffold/SKILL.md) | Edit the scaffold or install, reinstall or verify a production or workspace |
| [Installed guidance](.agents/skills/guidance/SKILL.md) | Write or link instructions under [scaffold prompting](../../.agents/skills/scaffold-prompting/SKILL.md), including copied root skills |
| [Contracts](.agents/skills/contracts/SKILL.md) | Write or change a public function, type or lint constant, its dependencies or its evidence statement |
