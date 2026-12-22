# Host

`@automovie/host` is AutoMovie's Node operational boundary for productions. It runs production commands, publishes files atomically, manages browser and encoder processes and transfers artifacts. The compiler decides identity, planning, admission and reuse. `automovie` installs the scaffold and launches commands. `@automovie/render` owns drawing and plans, and `@automovie/viewer` owns the interactive display. Follow the [package boundaries](../../.agents/skills/project/SKILL.md#packages).

| Task | Skill |
| --- | --- |
| Publish files, handle interruption or drive a child process | [Production commands](.agents/skills/commands/SKILL.md) |
| Supply identity or storage operations for a stored result, checkpoint, resume key or prepared archive, or transfer frames | [Reuse](.agents/skills/reuse/SKILL.md) |

## Production commands

Expose Node operations through the package root. Keep the [executable](src/executable/run.ts) compatible with the launcher's original argument vector. Resolve production paths from the supplied root and respect [production configuration](../../.agents/skills/project/SKILL.md#what-a-production-owns).

Load only the selected operation in [dispatch](src/internal/command/runHostCommand.ts). Declare each tool or sibling package a command uses as an optional peer, and require it only for commands that use it.

Submit declarations in one batch to the [compiler SDK](../../.agents/skills/project/SKILL.md#compiler-ownership). Forward findings and failures unchanged, and retry only on a plan the compiler issues.

Fix drawing in `render`, never by adapting a host.

## Verify

After changing the executable entry or its `./executable` export, also run the launcher's [loadProductionHost.test.ts](../cli/src/internal/command/loadProductionHost.test.ts).

When moving or renaming a skin preparation function, update [verifyHumanPreparation.ts](verifyHumanPreparation.ts), which the CI preparation check bundles.
