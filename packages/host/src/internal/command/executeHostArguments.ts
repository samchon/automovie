import { describeCliError } from "./describeCliError";
import type { runHostCommand } from "./runHostCommand";

/** Resolve launcher aliases on a private token copy before one dispatch. */
export function executeHostArguments(
  argv: readonly string[],
  root: string,
  commandDirectory: string,
  dispatch: typeof runHostCommand,
): Promise<number> {
  const args: string[] = argv.slice(3);
  let command: string = argv[2] ?? "";
  if (command === "check" && args[0] === "--preflight") {
    command = "doctor";
    args.shift();
  }
  return dispatch({ command, args }, root, commandDirectory, describeCliError);
}
