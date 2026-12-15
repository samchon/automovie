import { AutoMovieTemplateScaffold } from "@automovie/template";

import type { IAutoMovieCommand } from "../../command/IAutoMovieCommand";
import { readNameOption } from "./readNameOption";

/** Admit a workspace production installation request. */
export function readScaffoldAddArguments(
  args: readonly string[],
): IAutoMovieCommand {
  const positionals: string[] = [];
  let force: boolean = false;
  let name: string | undefined;
  for (let index: number = 0; index < args.length; index++) {
    const token: string = args[index]!;
    if (token === "--force") {
      if (force) throw new Error("--force may be supplied only once for add.");
      force = true;
    } else if (token === "--name") {
      if (name !== undefined)
        throw new Error("--name may be supplied only once for add.");
      name = readNameOption(args[++index]);
    } else if (token.startsWith("-"))
      throw new Error(
        `Unknown add option ${JSON.stringify(token)}; add accepts --name and --force.`,
      );
    else positionals.push(token);
  }
  if (positionals.length !== 1)
    throw new Error(
      `add needs exactly one shorts/<name> or series/<name> target; received ${positionals.length}.`,
    );

  // Split the one target into its closed family and one directory segment.
  const parts: string[] = positionals[0]!.split("/");
  const family: string = parts[0]!;
  if (parts.length !== 2 || (family !== "shorts" && family !== "series"))
    throw new Error(
      `add needs a shorts/<name> or series/<name> target; received ${JSON.stringify(positionals[0])}.`,
    );
  const directory: string = parts[1]!;
  let admitted: string;
  try {
    admitted = AutoMovieTemplateScaffold.assertProjectName(directory);
  } catch (cause) {
    throw new Error(
      `add needs one portable directory name after ${family}/; received ${JSON.stringify(directory)}.`,
      { cause },
    );
  }
  if (admitted !== directory)
    throw new Error(
      `add needs a directory name without surrounding spaces; received ${JSON.stringify(directory)}.`,
    );
  return {
    command: "add",
    family,
    directory,
    force,
    ...(name === undefined ? {} : { name }),
  };
}
