# CLI package

The `automovie` package owns the executable and its Node hosts: `create` and `add` install the scaffold, and `capture`, `inspect`, `render`, `review` and `check` run in a production directory. It owns FFmpeg, browser capture, file publication and the production page server. See the [package boundaries](../../.agents/skills/project/SKILL.md#packages).

## Boundaries

| Not here | Owner |
| --- | --- |
| Capture plans, frame schedules, encoding plans and request keys | `render` |
| The inspector page and its React components | `viewer` |
| Shipped prompts, contracts and production files | `template/scaffold` |
| Production checklist claims | `evidence` |

`render` launches nothing and reaches files, processes and pages only through hosts; this package implements those hosts. A planning or drawing change goes to `render` first, and the CLI host follows.

## Adding a command or option

`AutoMovieCliCommand.readArguments` parses tokens and its JSDoc is the command reference; keep the parser, that JSDoc and the site's `website/src/content/reference/cli.mdx` in step. Put each command in its own topic folder, as `capture/`, `render/` and `review/` are, with private code under `internal/`.

## Invariants

- `@automovie/render`, `playwright-core`, `ffmpeg-static` and `vite` are peers.
- `run` returns 0 or 1 and never calls `process.exit` itself.

`packages/cli/README.md` is copied from the root `README.md` at build and ignored by git; edit the root file instead.

## Checks

CLI tests live in `test/src/features/cli/` and are named `test_cli_<case>`; select them by substring under [validation](../../.agents/skills/development/validation.md#tests), using `pnpm test` for a case that resolves paths from its source file. A scaffold change also needs the generated-project checks under [scaffold distribution](../../.agents/skills/development/validation.md#scaffold-distribution). Run the source executable from the root with `pnpm automovie <command>`.
