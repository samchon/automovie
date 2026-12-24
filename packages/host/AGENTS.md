# Host

`@automovie/host` is AutoMovie's Node operational boundary for productions. It runs production commands, publishes files atomically, manages browser and encoder processes and transfers artifacts. The compiler decides identity, planning, admission and reuse. `automovie` installs the scaffold and launches commands. `@automovie/render` owns drawing and plans, and `@automovie/viewer` owns the interactive display.

| Task | Skill |
| --- | --- |
| Publish files, handle interruption or drive a child process | [Production commands](.agents/skills/commands/SKILL.md) |
| Supply identity or storage operations for a stored result, checkpoint, resume key or prepared archive, or transfer frames | [Reuse](.agents/skills/reuse/SKILL.md) |

## Production commands

Expose Node operations through the package root. Keep the [executable](src/commandLine/run.ts) compatible with the launcher's original argument vector. Resolve production paths from the supplied root and respect [production configuration](../cli/.agents/skills/scaffold/installation.md#what-a-production-owns).

Declare each command once in the [command table](src/internal/command/HOST_COMMANDS.ts), with its options and defaults in the records that its parser and help read. Load a command's operation only when it runs. Declare each tool or sibling package a command uses as an optional peer, and require it only for commands that use it.

Submit declarations in one batch to the compiler SDK, imported only from `@automovie/compiler`. Deliver what it returns together with its findings, unchanged, and retry only on a plan the compiler issues. A film that no one has approved is still delivered with its findings. The host supplies declarations and I/O and calculates no result of its own. When the compiler lacks something, add it there in general form or report it to its owner. Never make a substitute, a copy or a workaround here, not even for a time.

Fix drawing in `render`, never by adapting a host.

## Verify

After changing the executable entry or its `./executable` export, also run the launcher's [loadProductionHost.test.ts](../cli/src/internal/command/loadProductionHost.test.ts).
