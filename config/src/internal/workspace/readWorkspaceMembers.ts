import * as fs from "node:fs";
import * as path from "node:path";

import type { ISdkManifest } from "../surface/ISdkManifest";
import type { IWorkspaceMember } from "./IWorkspaceMember";
import { readMemberPatterns } from "./readMemberPatterns.ts";

/**
 * List the members of a workspace, sorted by folder.
 *
 * A folder without a manifest is no member, as for the package manager.
 *
 * @param root The folder that holds `pnpm-workspace.yaml`.
 * @param published When supplied, retain the published manifests by folder for this command.
 */
export function readWorkspaceMembers(
  root: string,
  published?: Map<string, ISdkManifest>,
): IWorkspaceMember[] {
  const members: IWorkspaceMember[] = [];
  for (
    const pattern of
    readMemberPatterns(
      fs.readFileSync(path.join(root, "pnpm-workspace.yaml"), "utf8"),
    )
  ) {
    const parent: string = pattern.slice(0, -"/*".length);
    const folders: string[] = pattern.endsWith("/*")
      ? fs.readdirSync(path.join(root, parent)).map(
          (name: string): string => `${parent}/${name}`,
        )
      : [pattern];
    for (const folder of folders) {
      const file: string = path.join(root, folder, "package.json");
      if (!fs.existsSync(file)) continue;
      const manifest: ISdkManifest & { private?: boolean } = JSON.parse(
        fs.readFileSync(file, "utf8"),
      );
      if (manifest.private !== true) published?.set(folder, manifest);
      members.push({
        name: manifest.name,
        folder,
        pattern,
        private: manifest.private === true,
      });
    }
  }
  return members.sort(
    (a: IWorkspaceMember, b: IWorkspaceMember): number => (a.folder < b.folder
      ? -1
      : 1),
  );
}
