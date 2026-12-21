# Host

`@automovie/host` is AutoMovie's Node operational boundary for productions. It runs production commands, publishes files atomically, manages browser and encoder processes and transfers authorized artifacts while delegating identity, planning, admission and reuse decisions to the compiler. `automovie` installs the scaffold and launches commands. `@automovie/render` owns drawing and plans, and `@automovie/viewer` owns the interactive display. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

| Task | Skill |
| --- | --- |
| Publish files, handle interruption or drive a child process | [Production commands](.agents/skills/commands/SKILL.md) |
| Change a cache, checkpoint, resume key, prepared archive or frame transfer, or reduce a command's cost | [Reuse](.agents/skills/reuse/SKILL.md) |

## Production commands

Expose Node operations through the package root. Keep the [executable](src/executable/run.ts) compatible with the launcher's original argument vector. Resolve production paths from the supplied root and respect [production configuration](../../.agents/skills/project/SKILL.md#what-a-production-owns).

Load only the selected operation in [dispatch](src/internal/command/runHostCommand.ts). Keep `@automovie/exchange`, `@automovie/render`, `esbuild`, `playwright-core`, `ffmpeg-static` and `vite` as optional peers. Require each tool only for commands that use it.

Submit declarations in one batch to the [compiler SDK](../../.agents/skills/project/SKILL.md#compiler-ownership). The compiler compares inputs, plans work, admits and verifies takes, and decides whether a result can be reused. Forward findings unchanged. A failed skin preparation stays a failure unless the compiler issues another plan. Never retry by independently computing the skin in the page.

Change drawing in `render` before adapting a host. Keep process startup, resource cleanup and file publication here.

## Verify

Run affected [unit tests](../../.agents/skills/development/testing/unit.md#suites) with `pnpm --filter @automovie/host test <path>` from the root. For dispatch changes, also check launcher resolution with `pnpm --filter automovie test loadProductionHost.test.ts`. When moving or renaming a skin preparation function, update [verifyHumanPreparation.ts](verifyHumanPreparation.ts), which the CI preparation check bundles. Verify external hosts and the installed SDK in [CI](../../.agents/skills/development/testing/running.md#ci).
