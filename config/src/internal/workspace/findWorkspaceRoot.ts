import * as fs from "node:fs";
import * as path from "node:path";

/** The nearest folder at or above another that lists the workspace's members. */
export function findWorkspaceRoot(folder: string): string {
  for (let root: string = folder;; root = path.dirname(root)) {
    if (fs.existsSync(path.join(root, "pnpm-workspace.yaml"))) return root;
    if (path.dirname(root) === root)
      throw new Error(`No pnpm-workspace.yaml lies at or above ${folder}.`);
  }
}
