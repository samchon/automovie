# {{title}}

An AutoMovie production: the folder of one film, made with your coding agent.

## Start

Install, then open this folder in your coding agent.

```bash
pnpm install
pnpm run dev
```

In a workspace, run `pnpm install` at the workspace root instead, and open the workspace root in your coding agent. `dev` opens a page that plays your films. Tell your agent the film you want; it asks what you want to decide before it writes.

## Where to look

Where each part of the film is kept.

| What | Where |
| --- | --- |
| What you commissioned and decided | `PROJECT.md` |
| The screenplay, one file per scene | `docs/body/screenplay/` |
| The 3D film | The page `pnpm run dev` serves |
| Which file must cite which | `evidence.config.ts` |
| Rendered videos | `media/automovie/<film>/videos/` |

AutoMovie ships `AGENTS.md` and the pages in `.agents/`, which a workspace keeps at its root. You may edit them and add your own skills. Every other file is yours.

The [guide](https://automovie.dev/docs/first-film/) explains each step, from the first conversation to the finished video.

## Update AutoMovie

Set the `automovie` catalog in `pnpm-workspace.yaml` to the new version and run `pnpm install`. Then run `pnpm exec automovie create . --force`. It brings the pages AutoMovie wrote in `AGENTS.md` and `.agents/` to the installed version, and adds missing catalog entries and any starter file this folder lacks. Every file you wrote or changed stays as it is, skills you added and pages you edited included, and the output lists the edited pages. Commit `.agents/automovie.json`, which records what AutoMovie wrote. In a workspace, run these at the workspace root and add `--workspace`.
