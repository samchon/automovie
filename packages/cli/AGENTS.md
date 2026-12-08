# CLI

`automovie` is the executable: scaffold installation and the Node hosts for FFmpeg, browser capture, file publication and production page serving. Plans and drawing belong to `render`, inspector components to `viewer`, shipped files to `template/scaffold` and production claims to `evidence`. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

## Hosts

Change plans and drawing in `render` before adapting a host. Keep `@automovie/render`, `esbuild`, `playwright-core`, `ffmpeg-static` and `vite` as optional peers; a command that needs one requires it in the production.

Keep edits to an existing production confined to `AGENTS.md` and `.agents/**`, and read each tool's configuration the way that tool reads it. [What a production owns](../../.agents/skills/project/SKILL.md#what-a-production-owns)

## Commands

Give each command a topic folder under `src/` with command types in `src/command/` and private helpers under `src/internal/`. Keep `AutoMovieCliCommand.readArguments`, its JSDoc and the [CLI reference](../../website/src/content/reference/cli.mdx) in sync. `AutoMovieCliCommand.run` returns 0 or 1; `src/bin.ts` runs unconditionally without a `require.main === module` guard so `ttsx` executes it, and sets `process.exitCode`.

## Verify

Run `pnpm automovie <command>` from the root. Run affected unit suites with `pnpm test <path>` from this package or `pnpm --filter automovie test <path>` from the root. Run host E2E scenarios under `test/src/integration/` with `pnpm test` from `test/` or from the root. For installer changes, verify the installed entry point and run `lint`, `evidence` and `test` in a generated project. [Testing](../../.agents/skills/development/testing/running.md)
