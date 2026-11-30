# CLI

`automovie` owns the executable, scaffold installation and the Node hosts for FFmpeg, browser capture, file publication and production page serving. Change plans and drawing in `render` before adapting the host. Change inspector components in `viewer`, shipped files in `template/scaffold` and production claims in `evidence`. [Package boundaries](../../.agents/skills/project/SKILL.md#packages).

## Change commands

Keep `AutoMovieCliCommand.readArguments`, its JSDoc and the [CLI reference](../../website/src/content/reference/cli.mdx) in sync. Give each command a topic folder with private code under `internal/`.

Keep `@automovie/render`, `playwright-core`, `ffmpeg-static` and `vite` as optional peers. `run` returns 0 or 1. The executable sets `process.exitCode`.

Edit the root `README.md`. The CLI build copies it into this package.

## Verify

Run `pnpm automovie <command>` from the root. Select `test_cli_<case>` under [validation](../../.agents/skills/development/validation.md#tests). Use `pnpm test --include <names...>` for cases that resolve paths from their source files. For installer changes, verify [scaffold distribution](../../.agents/skills/development/validation.md#scaffold-distribution).
