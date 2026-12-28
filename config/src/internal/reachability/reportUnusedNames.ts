import fs from "node:fs";
import path from "node:path";
import type { Project } from "typescript/sync";

import { readSdkProject } from "../program/readSdkProject.ts";
import type { ISdkManifest } from "../surface/ISdkManifest";
import type { ISdkPackage } from "../surface/ISdkPackage";
import { readSdkPackage } from "../surface/readSdkPackage.ts";
import type { IWorkspaceMember } from "../workspace/IWorkspaceMember";
import { readWorkspaceMembers } from "../workspace/readWorkspaceMembers.ts";
import { listPublicNames } from "./listPublicNames.ts";
import { unusedByPackage } from "./unusedByPackage.ts";

/** Print the public names of the packages that nothing outside their package uses. */
export function reportUnusedNames(args: readonly string[]): void {
  const root: string = process.cwd();
  const parsed = new Map<string, ISdkManifest>();
  const members = readWorkspaceMembers(root, parsed);
  const published: readonly IWorkspaceMember[] = members.filter(
    (member: IWorkspaceMember): boolean => !member.private,
  );
  const asked = new Set<string>();
  if (args.length === 0) {
    for (const { folder } of published) asked.add(folder);
  } else {
    const aliases = new Map<string, string>();
    for (const { folder } of published) {
      const name = path.posix.basename(folder);
      if (!aliases.has(folder)) aliases.set(folder, folder);
      if (!aliases.has(name)) aliases.set(name, folder);
    }
    for (const arg of args) {
      const folder = aliases.get(arg);
      if (folder === undefined) throw new Error(`No published package ${arg}`);
      asked.add(folder);
    }
  }

  const manifests: ReadonlyMap<string, ISdkPackage> = new Map(
    published.map((member: IWorkspaceMember): [string, ISdkPackage] => [
      member.folder,
      readSdkPackage(false, parsed.get(member.folder)!),
    ]),
  );

  const folders: [string | null, string][] = [];
  for (const member of members) {
    const src: string = path.posix.join(member.folder, "src");
    if (fs.existsSync(path.join(root, src)))
      folders.push([member.private ? null : member.folder, src]);
    if (member.private) continue;
    const manifest: ISdkPackage = manifests.get(member.folder)!;
    const seen: Set<string> = new Set(["src", "lib"]);
    for (const entry of manifest.files) {
      if (entry.startsWith("!") || /[*?[\]{}]/u.test(entry)) continue;
      const top: string = entry.split("/")[0]!;
      if (seen.has(top)) continue;
      seen.add(top);
      const extra: string = path.posix.join(member.folder, top);
      const full: string = path.join(root, extra);
      if (fs.existsSync(full) && fs.statSync(full).isDirectory())
        folders.push([null, extra]);
    }
  }

  const names: Map<string, string[]> = readSdkProject(
    root,
    "tsconfig.sdk.json",
    (project: Project): Map<string, string[]> =>
      new Map(
        [...asked].map((folder: string): [string, string[]] => {
          const manifest: ISdkPackage = manifests.get(folder)!;
          const exported: Set<string> = new Set(
            manifest.entries.flatMap((entry: string): string[] =>
              listPublicNames(
                project,
                path.join(root, folder, "src", entry),
              ),
            ),
          );
          return [
            folder,
            [...exported].sort((a: string, b: string): number =>
              a < b ? -1 : 1,
            ),
          ];
        }),
      ),
  );
  const unusedNames = unusedByPackage(names, sources());
  for (const [folder, own] of names) {
    const unused = unusedNames.get(folder)!;
    console.log(
      `\n== ${folder}: ${unused.length} of ${own.length} public names without a use outside`,
    );
    for (const line of unused) console.log(line);
  }
  /** Keep one folder listing and only read a file that another package can use. */
  function* sources() {
    for (const [owner, folder] of folders)
      for (
        const file of
        fs.readdirSync(path.join(root, folder), { recursive: true, encoding: "utf8" })
      ) {
        const program: boolean = PROGRAM.test(file);
        if (
          (!program &&
          !PAGE.test(file)) ||
          /(?:^|[\\/])node_modules(?:[\\/]|$)/u.test(file)
        )
          continue;
        const full: string = path.join(root, folder, file);
        if (fs.statSync(full).isFile())
          yield { owner, program, get text(): string { return fs.readFileSync(full, "utf8"); } };
      }
  }
}

const PROGRAM: RegExp = /\.[cm]?[jt]sx?$/u;
const PAGE: RegExp = /\.mdx?$/u;
