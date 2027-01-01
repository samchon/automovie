# `automovie`

The `automovie` package installs the command-line launcher and creates [AutoMovie](https://github.com/samchon/automovie/blob/master/README.md) productions. A production is the folder for one film. A pnpm workspace can hold several productions and share dependency versions between them.

## Create one production

Use Node.js 22.23.2 or later with npm and pnpm. Start in the parent directory of the new production.

```powershell
npx automovie create my-film
Set-Location my-film
pnpm install
pnpm exec automovie --help
pnpm run dev
```

Open the URL Vite prints. The [starter film](scaffold/production/src/composition/films/starter.ts) contains an empty scene. The [examples](scaffold/production/src/examples) show how to declare bodies, stage actions and compose shots.

## Create a workspace

Run `add` from the workspace root. It writes the production and registers its folder in `pnpm-workspace.yaml`. Run the second install there to resolve the new member's dependencies.

```powershell
npx automovie create studio --workspace
Set-Location studio
pnpm install
pnpm exec automovie add films/first
pnpm install
Set-Location films/first
pnpm run dev
```

Use `--name` with `create` or `add` to set the package name. Use `--force` to install into a nonempty directory. It fills in missing files and updates unmodified AutoMovie guidance. It preserves files you changed. A failed installation can leave some files in place.

## Command dispatch

`pnpm exec automovie --version` prints the launcher's version. Help combines launcher options with the commands of the [host](https://github.com/samchon/automovie/blob/master/packages/host/README.md) installed in the current production. The launcher resolves `@automovie/host` there and passes the original arguments to its `run` function.

From TypeScript, import `AutoMovieCliCommand` to parse or run a command, `AutoMovieCliScaffold` to assemble files in memory, or `AutoMovieCliLint.PRESET` for the lint configuration. See the [public exports](src/index.ts).
