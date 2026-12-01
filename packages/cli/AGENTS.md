# CLI

`automovie` is the executable: scaffold installation and the Node hosts for FFmpeg, browser capture, file publication and production page serving. Plans and drawing belong to `render`, inspector components to `viewer`, shipped files to `template/scaffold` and production claims to `evidence`. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

## Hosts

Change plans and drawing in `render` before adapting a host. Keep `@automovie/render`, `esbuild`, `playwright-core`, `ffmpeg-static` and `vite` optional peers; a command that needs one requires it in the production.

Read a production's configuration the way its tool does, so a rename or customization the tool accepts is never dropped. Replace only AutoMovie's shipped instructions, `AGENTS.md` and `.agents/**`, in an existing production, and keep every other file it has. [What a production owns](../../.agents/skills/project/SKILL.md#what-a-production-owns)

## Commands

Give each command a topic folder with its private code under `internal/`. Keep `AutoMovieCliCommand.readArguments`, its JSDoc and the [CLI reference](../../website/src/content/reference/cli.mdx) in sync. `run` returns 0 or 1, and the executable sets `process.exitCode`.

Edit the root `README.md`; packaging copies it into this package.

## Verify

Run `pnpm automovie <command>` from the root. Select `test_cli_<case>` cases under [validation](../../.agents/skills/development/validation.md#tests), using `pnpm test --include <names...>` for cases that resolve paths from their source files. For installer changes, verify [scaffold distribution](../../.agents/skills/development/validation.md#scaffold-distribution).
