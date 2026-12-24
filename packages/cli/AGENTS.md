# CLI

`automovie` installs the scaffold, prints its version and forwards production commands. The production's `@automovie/host` runs those commands and declares each of them. Name no production command, option or default in this package.

| Task | Skill |
| --- | --- |
| Generate, install or reinstall a production or workspace | [Scaffold](.agents/skills/scaffold/SKILL.md) |
| Decide where a rule for productions lives and keep installed guidance resolvable | [Installed guidance](.agents/skills/guidance/SKILL.md) |
| Route a command to the launcher or the production's host | [Launcher](.agents/skills/launcher/SKILL.md) |
| Check installed trees, reinstalls and the installed launcher | [Verification](.agents/skills/verification/SKILL.md) |

Shipped source of this package, `@automovie/host` and `@automovie/evidence` alone may import `node:` modules. Unpublished scripts of every package may too.

Edit the sources in `scaffold/`, never the `generated/` folder built from them. Write shipped text, including root skill pages the scaffold copies, under [scaffold prompting](../../.agents/skills/scaffold-prompting/SKILL.md).
