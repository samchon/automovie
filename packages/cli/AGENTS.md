# CLI

`automovie` installs the scaffold, prints its version and forwards production commands to the production's `@automovie/host`, which declares and runs them. Name no production command, option or default in `src/`, and check every command and option named by `scaffold/` scripts and instructions against `@automovie/host`'s [command table](../host/src/internal/command/HOST_COMMANDS.ts).

| Task | Skill |
| --- | --- |
| Generate, install, reinstall or verify a production or workspace | [Scaffold](.agents/skills/scaffold/SKILL.md) |
| Decide where a rule for productions lives and keep installed guidance resolvable | [Installed guidance](.agents/skills/guidance/SKILL.md) |
| Write or change a public function, type or lint constant, or its evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |

Ship only what serves every production. Never ship an instruction, setting or helper that works around a failure or lists the cases that pass. Repair the failure in the package that owns it.

- Edit the sources in `scaffold/`, never the `generated/` folder built from them. Write shipped text, including root skill pages the scaffold copies, under [scaffold prompting](../../.agents/skills/scaffold-prompting/SKILL.md).
- Shipped source may import `node:` modules only in this package, `@automovie/host` and `@automovie/evidence`. Unpublished scripts of every package may too.

## Launcher

Handle in the launcher only what needs no production: version, `create`, `add` and their part of help. Resolve every other command's host from the production's `package.json`, because a globally installed launcher would otherwise run its own SDK release against a production pinned to another. Forward the tokens as typed, and load a command's modules only when it runs.

Give setup instructions only when the host entry itself cannot be resolved, and rethrow every other failure.

The launcher ships without the host, so each keeps a copy of the error formatter. Change both together.
