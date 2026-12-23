import * as fs from "node:fs";
import * as path from "node:path";

import type { IAutoMovieCommand } from "../../command/IAutoMovieCommand";
import { CLI_USAGE } from "./CLI_USAGE";
import type { IProductionHost } from "./IProductionHost";
import { PRODUCTION_HOST_SETUP } from "./PRODUCTION_HOST_SETUP";
import { describeCliError } from "./describeCliError";
import { readCliArguments } from "./readCliArguments";
import { readCliPackageVersion } from "./readCliPackageVersion";

/**
 * Dispatch a CLI invocation and report its exit status.
 *
 * Each command loads its own modules when it runs, so `version` and the
 * scaffold commands never load the SDK the production hosts use.
 *
 * - `help` prints the launcher's part, then lets the working directory's host
 *   print the production commands or says how to install one.
 * - `version` is read from this package's `package.json`.
 * - `create` writes a single production, or with `--workspace` a workspace
 *   root, into the directory resolved against the working directory.
 * - `add` fills missing scaffold catalog entries in the working directory's
 *   `pnpm-workspace.yaml` and writes a production into
 *   `movies/<family>/<directory>`.
 * - Every other command goes to the working directory's host with the original
 *   vector, resolving to the host's status.
 *
 * `create` and `add` name the production by the typed `--name`, else by the
 * `name` of the target's `package.json`, which a reinstall keeps, else by the
 * npm-safe name derived from the target's last segment. `create` into the
 * working directory itself, which no `package.json` names, asks the terminal
 * instead, offering `automovie-examples`, and takes that name without asking
 * when no terminal is attached.
 *
 * Writing stderr can itself throw. The executable assigns the result to
 * `process.exitCode` so queued output can drain.
 *
 * @param argv The full process vector; its first two positions, the
 *   executable and the script, are skipped.
 * @param commandDirectory The folder of the running command module,
 *   `lib/command` once built and `src/command` from source, which locates this
 *   package's `package.json` and executable.
 * @param cwd The working directory: the production a production command runs
 *   in and the folder a scaffold target resolves against.
 * @returns The process exit code, 0 after queuing the requested stdout text or
 *   1 after queuing a caught error's message, its distinct causes and
 *   aggregated errors without stacks.
 */
export async function runCliCommand(
  argv: readonly string[],
  commandDirectory: string,
  cwd: string,
): Promise<number> {
  try {
    const command: IAutoMovieCommand = readCliArguments(argv.slice(2));
    if (command.command === "help") {
      process.stdout.write(CLI_USAGE);
      const { loadProductionHost } = await import("./loadProductionHost");
      const host: IProductionHost | null = await loadProductionHost(cwd);
      if (host !== null)
        return await host.run(
          [...argv.slice(0, 2), "--help"],
          cwd,
          commandDirectory,
        );
      process.stdout.write(`${PRODUCTION_HOST_SETUP}\n`);
      return 0;
    }
    if (command.command === "version") {
      process.stdout.write(`${readCliPackageVersion(commandDirectory)}\n`);
      return 0;
    }
    if (command.command === "production") {
      const { loadProductionHost } = await import("./loadProductionHost");
      const host: IProductionHost | null = await loadProductionHost(cwd);
      if (host === null)
        throw new Error(
          `The launcher itself has no command ${JSON.stringify(command.args[0])}, and no @automovie/host is installed in ${cwd} to run it.\n${PRODUCTION_HOST_SETUP}`,
        );
      return await host.run(argv, cwd, commandDirectory);
    }
    const [
      { writeScaffold },
      { selectScaffoldProjectName },
      { promptScaffoldProjectName },
    ] = await Promise.all([
      import("../scaffold/writeScaffold"),
      import("../scaffold/selectScaffoldProjectName"),
      import("../scaffold/promptScaffoldProjectName"),
    ]);
    // A typed, installed or derived name, else the terminal's answer for the
    // working directory itself, which only create can target.
    const name: (
      directory: string,
      typed: string | undefined,
    ) => Promise<string> = async (directory, typed) =>
      selectScaffoldProjectName({
        directory,
        cwd,
        ...(typed === undefined ? {} : { name: typed }),
      }) ?? (await promptScaffoldProjectName());
    if (command.command === "add") {
      const catalog: string = path.join(cwd, "pnpm-workspace.yaml");
      if (!fs.existsSync(catalog))
        throw new Error(
          `add runs at an AutoMovie workspace root, and ${cwd} has no pnpm-workspace.yaml; create one with automovie create <directory> --workspace.`,
        );
      const directory: string = path.join(
        cwd,
        "movies",
        command.family,
        command.directory,
      );
      process.stdout.write(
        writeScaffold(
          directory,
          {
            kind: "workspace-production",
            name: await name(directory, command.name),
          },
          command.force,
          catalog,
        ),
      );
      return 0;
    }
    process.stdout.write(
      writeScaffold(
        path.resolve(cwd, command.directory),
        {
          kind: command.workspace ? "workspace" : "production",
          name: await name(command.directory, command.name),
        },
        command.force,
      ),
    );
    return 0;
  } catch (error) {
    process.stderr.write(describeCliError(error));
    return 1;
  }
}
