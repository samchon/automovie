import * as fs from "node:fs";
import * as path from "node:path";

import type { IAutoMovieAddCommand } from "../../command/IAutoMovieAddCommand";
import { choosePackageName } from "./choosePackageName";
import { readMemberNames } from "./readMemberNames";
import { readMemberPath } from "./readMemberPath";
import { readWorkspacePatterns } from "./readWorkspacePatterns";
import { writeScaffold } from "./writeScaffold";

/**
 * Write a production into a folder of the workspace and list it as a member.
 *
 * @param root The workspace root, where the command runs.
 * @returns The report of written and kept files and the next steps.
 * @throws When the folder holds no workspace, or the member cannot be placed or
 *   named.
 */
export function runAdd(command: IAutoMovieAddCommand, root: string): string {
  const file: string = path.join(root, "pnpm-workspace.yaml");
  if (!fs.existsSync(file))
    throw new Error(
      `add runs at an AutoMovie workspace root, and ${root} has no pnpm-workspace.yaml; create one with automovie create <directory> --workspace.`,
    );
  const { parse }: typeof import("yaml") = require("yaml");
  const settings: { packages?: unknown } | null = parse(
    fs.readFileSync(file, "utf8"),
  );
  const member: string = readMemberPath(root, command.directory);
  const directory: string = path.join(root, member);
  return writeScaffold(
    directory,
    {
      kind: "workspace-production",
      name: choosePackageName(
        directory,
        command.name,
        readMemberNames(
          root,
          readWorkspacePatterns(settings?.packages),
          member,
        ),
      ),
      title: path.basename(directory),
      member,
    },
    command.force,
    file,
  );
}
