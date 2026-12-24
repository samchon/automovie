import { parseArgs } from "node:util";

import type { IAutoMovieAddCommand } from "../../command/IAutoMovieAddCommand";
import type { IAutoMovieCreateCommand } from "../../command/IAutoMovieCreateCommand";

/**
 * Read the tokens after `create` or `add`.
 *
 * Tokens follow Node's `util.parseArgs`: options may stand on either side of
 * the folder, and `--` ends them.
 *
 * @throws For an unknown option, an option without its value, or anything but
 *   one folder.
 */
export function readScaffoldArguments(
  command: "add" | "create",
  args: readonly string[],
): IAutoMovieAddCommand | IAutoMovieCreateCommand {
  const {
    values,
    positionals,
  }: {
    values: { name?: string; force?: boolean; workspace?: boolean };
    positionals: string[];
  } = parseArgs({
    args: [...args],
    strict: true,
    allowPositionals: true,
    options: {
      name: { type: "string" },
      force: { type: "boolean" },
      workspace: { type: "boolean" },
    },
  });
  if (command === "add" && values.workspace !== undefined)
    throw new Error(
      "add writes one production into a workspace and takes no --workspace.",
    );
  const [directory]: string[] = positionals;
  if (
    positionals.length !== 1 ||
    directory === undefined ||
    directory.trim() === ""
  )
    throw new Error(
      `${command} needs exactly one folder; received ${JSON.stringify(positionals)}.`,
    );
  const request: Pick<IAutoMovieAddCommand, "directory" | "force" | "name"> = {
    directory,
    force: values.force ?? false,
    ...(values.name === undefined ? {} : { name: values.name }),
  };
  return command === "add"
    ? { command, ...request }
    : { command, ...request, workspace: values.workspace ?? false };
}
