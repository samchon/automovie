import * as path from "node:path";

import type { IAutoMovieCommand } from "../../command/IAutoMovieCommand";
import { PACKAGE_ROOT } from "../PACKAGE_ROOT";
import { readCliManifest } from "../readCliManifest";
import { CLI_USAGE } from "./CLI_USAGE";
import type { IProductionHost } from "./IProductionHost";
import { PRODUCTION_HOST_SETUP } from "./PRODUCTION_HOST_SETUP";
import { describeCliError } from "./describeCliError";
import { readCliArguments } from "./readCliArguments";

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
 * - `add` writes a production into a folder of the workspace in the working
 *   directory and completes that workspace's `pnpm-workspace.yaml`.
 * - Every other command goes to the working directory's host with the original
 *   vector, resolving to the host's status.
 *
 * Writing stderr can itself throw. The executable assigns the result to
 * `process.exitCode` so queued output can drain.
 *
 * @param argv The full process vector; its first two positions, the
 *   executable and the script, are skipped.
 * @param cwd The working directory: the production a production command runs
 *   in and the folder a scaffold target resolves against.
 * @returns The process exit code, 0 after queuing the requested stdout text or
 *   1 after queuing a caught error's message, its distinct causes and
 *   aggregated errors without stacks.
 */
export async function runCliCommand(
  argv: readonly string[],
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
          locateExecutable(),
        );
      process.stdout.write(`${PRODUCTION_HOST_SETUP}\n`);
      return 0;
    }
    if (command.command === "version") {
      process.stdout.write(`${readCliManifest(PACKAGE_ROOT).version}\n`);
      return 0;
    }
    if (command.command === "production") {
      const { loadProductionHost } = await import("./loadProductionHost");
      const host: IProductionHost | null = await loadProductionHost(cwd);
      if (host === null)
        throw new Error(
          `The launcher itself has no command ${JSON.stringify(command.args[0])}, and no @automovie/host is installed in ${cwd} to run it.\n${PRODUCTION_HOST_SETUP}`,
        );
      return await host.run(argv, cwd, locateExecutable());
    }
    if (command.command === "add") {
      const { runAdd } = await import("../scaffold/runAdd");
      process.stdout.write(runAdd(command, cwd));
      return 0;
    }
    const { runCreate } = await import("../scaffold/runCreate");
    process.stdout.write(runCreate(command, cwd));
    return 0;
  } catch (error) {
    process.stderr.write(describeCliError(error));
    return 1;
  }
}

/** The executable this package's manifest names, built or not. */
function locateExecutable(): string {
  return path.join(PACKAGE_ROOT, readCliManifest(PACKAGE_ROOT).bin.automovie);
}
