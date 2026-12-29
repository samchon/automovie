import type { IHostCommand } from "./IHostCommand";
import { formatHostCommandHelp } from "./formatHostCommandHelp";
import { formatHostHelp } from "./formatHostHelp";

/** Select a command and its untouched arguments or the help text to print. */
export function selectHostCommand(
  commands: readonly IHostCommand[],
  argv: readonly string[],
): string | { command: IHostCommand; args: readonly string[] } {
  const [name, ...args] = argv.slice(2);
  if (args.length === 0 && asksHelp(name)) return formatHostHelp(commands);
  const command = commands.find((entry) => entry.name === name);
  if (command === undefined)
    throw new Error(`Unknown command ${JSON.stringify(name ?? "")}. See automovie --help.`);
  if (args.length === 1 && asksHelp(args[0])) return formatHostCommandHelp(command);
  return { command, args };
}

function asksHelp(token: string | undefined): boolean {
  return token === "-h" || token === "--help";
}
