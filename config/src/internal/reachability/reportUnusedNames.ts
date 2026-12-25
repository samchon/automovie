import fs from "node:fs";
import path from "node:path";
import type { Project } from "typescript/sync";

import { readSdkProject } from "../program/readSdkProject.ts";
import type { INameUses } from "./INameUses";
import { collectNameUses } from "./collectNameUses.ts";
import { listPublicNames } from "./listPublicNames.ts";
import { selectUnusedNames } from "./selectUnusedNames.ts";

/** Print the public names of the packages that nothing outside their package uses. */
export function reportUnusedNames(args: readonly string[]): void {
  const root: string = process.cwd();
  const packages: string[] = fs.readdirSync(path.join(root, "packages")).filter(
    (name: string): boolean => fs.existsSync(path.join(root, "packages", name, "src")),
  );
  const unknown: string | undefined = args.find(
    (name: string): boolean => !packages.includes(name),
  );
  if (unknown !== undefined) throw new Error(`No package folder packages/${unknown}`);
  const asked: readonly string[] = args.length
    ? args
    : packages.filter((name: string): boolean =>
      fs.existsSync(path.join(root, "packages", name, "src", "index.ts")));

  /** The texts of each folder, by the package that owns it. */
  const texts: { owner: string | null; file: string; text: string }[] = [
    ...packages.map((name: string): [string | null, string] => [name, `packages/${name}/src`]),
    [null, "packages/cli/scaffold"] as [null, string],
    [null, "test/src"] as [null, string],
    [null, "website/src"] as [null, string],
  ].flatMap(([owner, folder]: [string | null, string]) =>
    fs.readdirSync(path.join(root, folder), { recursive: true, encoding: "utf8" })
      .filter((file: string): boolean => PROGRAM.test(file) || PAGE.test(file))
      .map((file: string) => ({
        owner, file, text: fs.readFileSync(path.join(root, folder, file), "utf8"),
      })));

  const names: Map<string, string[]> = readSdkProject(
    root,
    "tsconfig.sdk.json",
    (project: Project): Map<string, string[]> =>
      new Map(asked.map((name: string): [string, string[]] =>
        [name, listPublicNames(project, path.join(root, "packages", name, "src", "index.ts"))])),
  );
  for (const [name, own] of names) {
    const uses: INameUses = { words: new Set(), whole: new Set(), members: new Set() };
    for (const { owner, file, text } of texts)
      if (owner !== name) collectNameUses(uses, text, PROGRAM.test(file));
    const unused: string[] = selectUnusedNames(own, uses);
    console.log(`\n== packages/${name}: ${unused.length} of ${own.length} public names without a use outside`);
    for (const line of unused) console.log(line);
  }
}

const PROGRAM: RegExp = /\.[cm]?[jt]sx?$/u;
const PAGE: RegExp = /\.mdx?$/u;
