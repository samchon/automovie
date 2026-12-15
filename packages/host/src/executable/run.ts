import { describeCliError } from "../internal/command/describeCliError";
import { runHostCommand } from "../internal/command/runHostCommand";

/** Execute one production operation with the original process arguments. */
export async function run(
  argv: readonly string[],
  root: string,
  commandDirectory: string,
): Promise<number> {
  const args: string[] = argv.slice(3);
  let command: string = argv[2] ?? "";
  if (command === "check" && args[0] === "--preflight") {
    command = "doctor";
    args.shift();
  }
  return runHostCommand(
    { command, args },
    root,
    commandDirectory,
    describeCliError,
  );
}
