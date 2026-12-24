/** Help for what the launcher runs itself. */
export const CLI_USAGE: string = `automovie: scaffold an AutoMovie project and run its production commands

Usage:
  npx automovie create <directory> [--workspace] [--name <name>] [--force]
  pnpm automovie add <folder> [--name <name>] [--force]
  pnpm automovie <production command> [arguments]

Launcher commands:
  create         Write a single production, or with --workspace a pnpm
                 workspace root for several.
  add            From a workspace root, write a production into any folder of
                 the workspace and list it in pnpm-workspace.yaml.

Launcher options:
  --workspace    Create a pnpm workspace root instead of a single production.
  --name         Package name. Defaults to the name in the target's
                 package.json, else to its folder name in Latin letters.
  --force        Install into a non-empty directory. Updates the AGENTS.md and
                 .agents/ pages AutoMovie wrote, writes missing files and
                 keeps every file you wrote or changed.
  -h, --help     Show this help, alone or as the only token after a command.
  -v, --version  Print the launcher's version, alone.

`;
