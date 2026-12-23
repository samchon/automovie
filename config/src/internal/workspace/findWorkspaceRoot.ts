import * as fs from "node:fs";
import * as path from "node:path";

/** The nearest folder at or above another that lists the workspace's members. */
export function findWorkspaceRoot(folder: string): string {
  if (fs.existsSync(path.join(folder, "pnpm-workspace.yaml"))) return folder;
  const parent: string = path.dirname(folder);
  if (parent === folder) throw new Error("No pnpm-workspace.yaml lies above the working folder.");
  return findWorkspaceRoot(parent);
}
