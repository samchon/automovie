# CLI

`automovie` is the executable: scaffold installation and the Node hosts for FFmpeg, browser capture, file publication and production page serving. Plans and drawing belong to `render`, inspector components to `viewer`, and shipped files to `scaffold`. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

## Hosts

Change plans and drawing in `render` before adapting a host. Keep `@automovie/render`, `esbuild`, `playwright-core`, `ffmpeg-static` and `vite` as optional peers; a command that needs one requires it in the production.

Keep edits to an existing production confined to `AGENTS.md` and `.agents/**`, and read each tool's configuration the way that tool reads it. [What a production owns](../../.agents/skills/project/SKILL.md#what-a-production-owns)

## Commands

Give each command a topic folder under `src/` with command types in `src/command/` and private helpers under `src/internal/`. Keep `AutoMovieCliCommand.readArguments`, its JSDoc and the help text in `src/internal/command/CLI_USAGE.ts` in sync. `AutoMovieCliCommand.run` returns 0 or 1; `src/bin.ts` runs unconditionally without a `require.main === module` guard so `ttsx` executes it, and sets `process.exitCode`.

## Shipped files

Edit the shipped `AGENTS.md` and skills, written for production agents, in `scaffold/instructions/`. Edit starter files in `scaffold/production/` or `scaffold/workspace/`. `build/prepare.ts` builds the published `generated/` from `scaffold/`, the root skills and `pnpm-workspace.yaml`, so edit those sources, never `generated/`.

Follow [scaffold prompting](../../.agents/skills/scaffold-prompting/SKILL.md) for `$` placeholders. Name a shipped root ignore file `_gitignore`; the installer writes it as `.gitignore`. Declare SDK dependencies with `catalog:automovie` and third-party dependencies with default `catalog:` so `build/prepare.ts` maps their ranges from `pnpm-workspace.yaml` without leaking internal catalog names.

Ship `vite.config.ts` as a plain Vite config that imports nothing from AutoMovie, and ship no machinery or repository internals. [What a production owns](../../.agents/skills/project/SKILL.md#what-a-production-owns)

## Verify

Run `pnpm --filter automovie prepare` after a scaffold or shared-skill change.

Run `pnpm automovie <command>` from the root. Run affected unit suites with `pnpm test <path>` from this package or `pnpm --filter automovie test <path>` from the root. Select host scenarios under `test/src/e2e/` with `pnpm test --include <terms>` from `test/`. For installer changes, verify the installed entry point and run `lint` and `test` in a generated project. [Testing](../../.agents/skills/development/testing/running.md)
