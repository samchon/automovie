# Host

`@automovie/host` runs production commands in Node. `automovie` installs the scaffold and launches commands. `render` owns drawing and plans, and `viewer` owns the interactive display. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

## Production commands

Expose Node operations through the package root. Keep the [executable](src/executable/run.ts) compatible with the launcher's original argument vector. Resolve production paths from the supplied root and respect [production configuration](../../.agents/skills/project/SKILL.md#what-a-production-owns).

Load only the selected operation in [dispatch](src/internal/command/runHostCommand.ts). Keep `@automovie/render`, `esbuild`, `playwright-core`, `ffmpeg-static` and `vite` as optional peers. Require each tool only for commands that use it.

Change drawing and plans in `render` before adapting a host. Keep process startup, resource cleanup and file publication here. Follow [commands](.agents/skills/commands/SKILL.md) when publishing files, handling interruption or driving a child process.

## Verify

Run affected [unit tests](../../.agents/skills/development/testing/unit.md#suites) with `pnpm --filter @automovie/host test <path>` from the root. For dispatch changes, also check launcher resolution with `pnpm --filter automovie test loadProductionHost.test.ts`. Verify external hosts and the installed SDK in [CI](../../.agents/skills/development/testing/running.md#ci).
