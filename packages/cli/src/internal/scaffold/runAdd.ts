import * as fs from "node:fs";
import * as path from "node:path";
import type { Document } from "yaml";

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
  if (!fs.existsSync(file) || !fs.statSync(file).isFile())
    throw new Error(
      `add runs at an AutoMovie workspace root, and ${root} has no pnpm-workspace.yaml; create one with automovie create <directory> --workspace.`,
    );
  const { parseDocument }: typeof import("yaml") = require("yaml");
  let document: Document;
  let source: string;
  let target: string;
  let parsed: unknown;
  try {
    target = fs.realpathSync(file);
    source = fs.readFileSync(target, "utf8");
    document = parseDocument(source, { merge: true });
    if (document.errors.length) throw document.errors[0];
    parsed = document.toJS({ mapAsMap: true });
  } catch (error: unknown) {
    throw new Error(
      `Invalid ${file}: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
  if (!(parsed instanceof Map))
    throw new Error(`Invalid ${file}: expected a YAML mapping.`);
  const packages: unknown = parsed.get("packages");
  if (!document.has("packages") || packages === undefined || packages === null)
    throw new Error(
      `add runs at an AutoMovie workspace root, and ${file} declares no packages list; create a workspace with automovie create <directory> --workspace.`,
    );
  let patterns: readonly string[];
  try {
    patterns = readWorkspacePatterns(packages);
  } catch (error: unknown) {
    throw new Error(
      `Invalid ${file}: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
  const member: string = readMemberPath(root, command.directory);
  const directory: string = path.join(root, member);
  return writeScaffold(
    directory,
    {
      kind: "workspace-production",
      name: choosePackageName(
        directory,
        command.name,
        readMemberNames(root, patterns, member),
      ),
      title: path.basename(directory),
      member,
    },
    command.force,
    { file, target, source, document, root: parsed, patterns },
  );
}
