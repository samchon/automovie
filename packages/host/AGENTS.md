# Host

`@automovie/host` is AutoMovie's Node operational boundary for productions. It runs production commands, publishes files atomically, manages browser and encoder processes and transfers artifacts. The compiler decides identity, planning, admission and reuse. `automovie` installs the scaffold and launches commands. `@automovie/render` owns drawing, and is where a drawing fault is fixed.

| Task | Skill |
| --- | --- |
| Publish files, handle interruption or drive a child process | [Production commands](.agents/skills/commands/SKILL.md) |
| Store or restore a result, resume a run or transfer frames | [Reuse](.agents/skills/reuse/SKILL.md) |

Keep the executable compatible with the launcher's original argument vector, and respect [production configuration](../cli/.agents/skills/scaffold/installation.md#what-a-production-owns). Declare each command once in the [command table](src/internal/command/HOST_COMMANDS.ts). Declare each tool or sibling package a command uses as an optional peer, and require it only for commands that use it.

The host supplies declarations and I/O and calculates no result of its own. It imports the compiler SDK only from `@automovie/compiler` and delivers what that returns together with its findings, unchanged, also for a film that no one has approved. When the compiler lacks a calculation, add it there in general form or report it to its owner. Never make it here.

After changing the executable entry or its `./executable` export, also run the launcher's [loadProductionHost.test.ts](../cli/src/internal/command/loadProductionHost.test.ts).
