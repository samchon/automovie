import * as path from "node:path";

import type { IAutoMovieCreateCommand } from "../../command/IAutoMovieCreateCommand";
import { choosePackageName } from "./choosePackageName";
import { writeScaffold } from "./writeScaffold";

/**
 * Write a standalone production or a workspace root.
 *
 * @param cwd The folder a relative target resolves against.
 * @returns The report of written, kept and removed files and the next steps.
 */
export function runCreate(
  command: IAutoMovieCreateCommand,
  cwd: string,
): string {
  const directory: string = path.resolve(cwd, command.directory);
  const name: string = choosePackageName(directory, command.name);
  return writeScaffold(
    directory,
    {
      kind: command.workspace ? "workspace" : "production",
      name,
      title: path.basename(directory) || name,
    },
    command.force,
  );
}
