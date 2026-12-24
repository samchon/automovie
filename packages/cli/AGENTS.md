# CLI

`automovie` installs the scaffold, prints its version and forwards production commands. The production's `@automovie/host` runs those commands and declares each of them. Name no production command, option or default in this package.

| Task | Skill |
| --- | --- |
| Generate, install, reinstall or verify a production or workspace | [Scaffold](.agents/skills/scaffold/SKILL.md) |
| Decide where a rule for productions lives and keep installed guidance resolvable | [Installed guidance](.agents/skills/guidance/SKILL.md) |

Shipped source of this package, `@automovie/host` and `@automovie/evidence` alone may import `node:` modules. Unpublished scripts of every package may too.

Edit the sources in `scaffold/`, never the `generated/` folder built from them. Write shipped text, including root skill pages the scaffold copies, under [scaffold prompting](../../.agents/skills/scaffold-prompting/SKILL.md).

## Launcher

Handle in the launcher only what needs no production: version, `create`, `add` and their part of help. Resolve every other command's host from the production's `package.json`, because a globally installed launcher would otherwise run its own SDK release against a production pinned to another. Forward the tokens as typed.

Give setup instructions only when the host entry itself cannot be resolved, and rethrow every other failure. Load a command's modules only when it runs.

The launcher and the host each keep a copy of the error formatter, because the launcher ships without the host. Change both copies together.
