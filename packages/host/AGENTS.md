# Host

`@automovie/host` runs production commands, publishes files, manages browser and encoder processes and transfers artifacts. The compiler decides identity, planning, admission and reuse, `@automovie/render` owns drawing, and `automovie` launches the commands.

| Task | Skill |
| --- | --- |
| Write or change a public function, or its evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Publish files, handle interruption or drive a child process | [Production commands](.agents/skills/commands/SKILL.md) |
| Store or restore a result, resume a run or transfer frames | [Reuse](.agents/skills/reuse/SKILL.md) |

Calculate no result here. Import the compiler SDK only from `@automovie/compiler`, and deliver what it returns with its findings, unchanged, also for a film no one has approved. When it lacks a calculation, such as a duration or a verdict, add it there in general form or report it to its owner.

- Never add a command, flag or path for one production. When its command fails, repair the general command or the package behind it.
- Keep pure check verdicts, staged sample decoding, frame-grid windows, world-frame conventions and cache-key descriptions in `@automovie/compiler` or their owning packages, and route compiler-layer film calculations through `@automovie/compiler` rather than importing `@automovie/film` directly.
- Declare each command once in the [command table](src/internal/command/HOST_COMMANDS.ts), and each tool or sibling package a command uses as an optional peer, required only when that command runs.
- Keep the executable compatible with the launcher's original argument vector, and respect [production configuration](../cli/.agents/skills/scaffold/SKILL.md#what-a-production-owns).
- After changing the executable entry or its `./executable` export, also run the launcher's [loadProductionHost.test.ts](../cli/src/internal/command/loadProductionHost.test.ts).
