# {{title}}

An AutoMovie workspace: several films that share instructions, package versions and code.

## Add a film

Each film is its own production.

```bash
pnpm install
pnpm automovie add movies/my-film
pnpm install
```

A film can sit in any folder here. `add` lists it in `pnpm-workspace.yaml`. Its own commands, such as `pnpm run dev`, run in its folder. Open this root folder in your coding agent, so it reads the shared `AGENTS.md`, and tell it the film you want.

## Where things are

Each film keeps its own folder; the rest is shared.

| What | Where |
| --- | --- |
| The films | The folders `pnpm-workspace.yaml` lists |
| Code several films share | `packages/` |
| Instructions every film's agent follows | `AGENTS.md`, `.agents/skills/` |

The [guide](https://automovie.dev/docs/setup/workspace/) explains workspaces.

## Update AutoMovie

Set the `automovie` catalog in `pnpm-workspace.yaml` to the new version and run `pnpm install`. Then run `pnpm exec automovie create . --workspace --force` here. It replaces `AGENTS.md` and `.agents/` with the installed version's, removes the instructions that version no longer ships, and adds missing catalog entries and any starter file this folder lacks. Every other existing file stays as it is.
