/** Help for what the launcher runs itself. */
export const CLI_USAGE: string = `automovie: scaffold an AutoMovie project and run its production commands

Usage:
  npx automovie create <directory> [--workspace] [--name <name>] [--force]
  pnpm automovie add <shorts|series>/<name> [--name <name>] [--force]
  pnpm automovie <production command> [arguments]

Launcher commands:
  create         Write a single production, or with --workspace a pnpm
                 workspace root for movies/shorts, movies/series and packages.
  add            From a workspace root, write a production at
                 movies/<family>/<name>: shorts run brief -> screenplay, series
                 the long route.

Launcher options:
  --workspace    Create a pnpm workspace root instead of a single production.
  --name         Package name. Defaults to the name in the target's
                 package.json; else create asks for one when the target is the
                 current directory, and otherwise uses the directory name.
  --force        Install into a non-empty directory. Replaces AutoMovie's
                 AGENTS.md and .agents/, writes missing files and keeps every
                 other existing file.
  -h, --help     Show this help, alone or as the only token after a command.
  -v, --version  Print the launcher's version, alone.

`;
