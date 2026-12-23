import { HOST_COMMANDS } from "../internal/command/HOST_COMMANDS";
import { runHostCommand } from "../internal/command/runHostCommand";

/**
 * Execute one production operation with the original process arguments.
 *
 * @param executable The launcher's executable, whether or not it is built.
 */
export async function run(
  argv: readonly string[],
  root: string,
  executable: string,
): Promise<number> {
  return runHostCommand(HOST_COMMANDS, argv, root, executable);
}
