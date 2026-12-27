import fs from "node:fs";
import path from "node:path";
import type { Project } from "typescript/sync";

import { readSdkProject } from "../program/readSdkProject.ts";
import type { ISdkPackage } from "../surface/ISdkPackage";
import { readSdkPackage } from "../surface/readSdkPackage.ts";
import type { IWorkspaceMember } from "../workspace/IWorkspaceMember";
import { readWorkspaceMembers } from "../workspace/readWorkspaceMembers.ts";
import { listPublicNames } from "./listPublicNames.ts";
import { unusedByPackage } from "./unusedByPackage.ts";

/** Print the public names of the packages that nothing outside their package uses. */
export function reportUnusedNames(args: readonly string[]): void {
  const root: string = process.cwd();
  const members: readonly IWorkspaceMember[] = readWorkspaceMembers(root);
  const published: readonly IWorkspaceMember[] = members.filter(
    (member: IWorkspaceMember): boolean => !member.private,
  );
  const findMember = (arg: string): IWorkspaceMember | undefined =>
    published.find(
      (member: IWorkspaceMember): boolean =>
        member.folder === arg || path.posix.basename(member.folder) === arg,
    );
  const unknown: string | undefined = args.find(
    (arg: string): boolean => findMember(arg) === undefined,
  );
  if (unknown !== undefined) throw new Error(`No published package ${unknown}`);
  const asked: readonly IWorkspaceMember[] = args.length
    ? args.map((arg: string): IWorkspaceMember => findMember(arg)!)
    : published;

  const manifests: ReadonlyMap<string, ISdkPackage> = new Map(
    published.map((member: IWorkspaceMember): [string, ISdkPackage] => [
      member.folder,
      readSdkPackage(
        false,
        fs.readFileSync(path.join(root, member.folder, "package.json"), "utf8"),
      ),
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
        asked.map((member: IWorkspaceMember): [string, string[]] => {
          const manifest: ISdkPackage = manifests.get(member.folder)!;
          const exported: Set<string> = new Set(
            manifest.entries.flatMap((entry: string): string[] =>
              listPublicNames(
                project,
                path.join(root, member.folder, "src", entry),
              ),
            ),
          );
          return [
            member.folder,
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
