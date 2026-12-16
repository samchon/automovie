import { executeHostArguments } from "../internal/command/executeHostArguments";
import { runHostCommand } from "../internal/command/runHostCommand";

/** Execute one production operation with the original process arguments. */
export async function run(
  argv: readonly string[],
  root: string,
  commandDirectory: string,
): Promise<number> {
  return executeHostArguments(argv, root, commandDirectory, runHostCommand);
}
