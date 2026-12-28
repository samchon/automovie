import type { IHostCommand } from "./IHostCommand";
import { formatHostCommandHelp } from "./formatHostCommandHelp";
import { formatHostHelp } from "./formatHostHelp";
import { withProcessAbort } from "./withProcessAbort";

/**
 * Run the command an argument vector names, or print help.
 *
 * A help flag asks for help when it is the only token or the only token after
 * a command. Beside another token it belongs to the command. The first SIGINT
 * or SIGTERM aborts the signal handed to the command; a repeated signal is
 * left to Node.
 *
 * @param commands The commands to choose from.
 * @param argv The full process vector, starting with the executable and script.
 * @throws For a missing or unknown command, or when the command fails.
 */
export async function runHostCommand(
  commands: readonly IHostCommand[],
  argv: readonly string[],
  root: string,
  executable: string,
): Promise<number> {
  const [name, ...args]: readonly string[] = argv.slice(2);
  if (args.length === 0 && asksHelp(name)) {
    process.stdout.write(formatHostHelp(commands));
    return 0;
  }
  const command: IHostCommand | undefined = commands.find(
    (entry: IHostCommand): boolean => entry.name === name,
  );
  if (command === undefined)
    throw new Error(
      `Unknown command ${JSON.stringify(name ?? "")}. See automovie --help.`,
    );
  if (args.length === 1 && asksHelp(args[0])) {
    process.stdout.write(formatHostCommandHelp(command));
    return 0;
  }
  return withProcessAbort((signal: AbortSignal): Promise<number> =>
    command.run({ root, args, executable, signal }),
  );
}

/** Whether a token is a help flag. */
function asksHelp(token: string | undefined): boolean {
  return token === "-h" || token === "--help";
}
