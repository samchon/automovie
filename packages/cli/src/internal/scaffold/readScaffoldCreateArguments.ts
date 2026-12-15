import type { IAutoMovieCommand } from "../../command/IAutoMovieCommand";
import { readNameOption } from "./readNameOption";

/** Admit a new workspace or production installation request. */
export function readScaffoldCreateArguments(
  args: readonly string[],
): IAutoMovieCommand {
  const positionals: string[] = [];
  let workspace: boolean = false;
  let force: boolean = false;
  let name: string | undefined;
  for (let index: number = 0; index < args.length; index++) {
    const token: string = args[index]!;
    if (token === "--force") {
      if (force)
        throw new Error("--force may be supplied only once for create.");
      force = true;
    } else if (token === "--workspace") {
      if (workspace)
        throw new Error("--workspace may be supplied only once for create.");
      workspace = true;
    } else if (token === "--name") {
      if (name !== undefined)
        throw new Error("--name may be supplied only once for create.");
      name = readNameOption(args[++index]);
    } else if (token.startsWith("-"))
      throw new Error(
        `Unknown create option ${JSON.stringify(token)}; create accepts --workspace, --name and --force (spell a directory beginning with - as ./${token}).`,
      );
    else positionals.push(token);
  }
  if (positionals.length !== 1)
    throw new Error(
      `create needs exactly one target directory; received ${positionals.length}.`,
    );
  const directory: string = positionals[0]!;
  if (directory.trim().length === 0)
    throw new Error("create needs a non-blank target directory.");
  return {
    command: "create",
    directory,
    workspace,
    force,
    ...(name === undefined ? {} : { name }),
  };
}
