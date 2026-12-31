import type { IHostCommand } from "./IHostCommand";
import { selectHostCommand } from "./selectHostCommand";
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
  const selected = selectHostCommand(commands, argv);
  if (typeof selected === "string") {
    process.stdout.write(selected);
    return 0;
  }
  const { command, args } = selected;
  return withProcessAbort((signal: AbortSignal): Promise<number> =>
    command.run({ root, args, executable, signal }),
  );
}
