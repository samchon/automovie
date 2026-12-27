import fs from "node:fs";
import path from "node:path";
import { isStringLiteralLikeNode, type SourceFile } from "typescript/ast";
import type { Project } from "typescript/sync";

import type { ISdkPackage } from "../surface/ISdkPackage";
import { readSdkPackage } from "../surface/readSdkPackage.ts";
import { SOURCE_ENDINGS } from "../workspace/SOURCE_ENDINGS.ts";
import type { IUnusedFiles } from "./IUnusedFiles";
import { classifyUnusedFiles } from "./classifyUnusedFiles.ts";

/** Lists or deletes the unused files of one package and returns its exit code. */
export function sweepPackage(
  project: Project,
  root: string,
  name: string,
  apply: boolean,
): number {
  const folder: string = path.join(root, "packages", name);
  const manifest: ISdkPackage = readSdkPackage(
    false,
    fs.readFileSync(path.join(folder, "package.json"), "utf8"),
  );
  const sources: Map<string, SourceFile> = new Map();
  for (const file of project.program.getSourceFileNames()) {
    const relative: string = path.relative(folder, file).split(path.sep).join(
      "/",
    );
    if (relative.startsWith("src/"))
      sources.set(relative, project.program.getSourceFile(file)!);
  }
  const lower: Map<string, string> = new Map(
    [...sources.keys()].map((file: string): [string, string] => [
      file.toLowerCase(),
      file,
    ]),
  );
  const imports: Map<string, string[]> = new Map();
  const broken: string[] = [];
  for (const [file, source] of sources) {
    const targets: string[] = [];
    for (const node of source.imports) {
      if (!isStringLiteralLikeNode(node)) continue;
      const specifier: string = node.text;
      if (specifier === manifest.name) targets.push("src/index.ts");
      if (!specifier.startsWith(".")) continue;
      const base: string = path.posix.join(path.posix.dirname(file), specifier);
      const candidates: string[] = [
        base,
        ...SOURCE_ENDINGS.map((ending: string): string => `${base}.${ending}`),
        ...SOURCE_ENDINGS.map(
          (ending: string): string => `${base}/index.${ending}`,
        ),
        ...(base.endsWith(".js")
          ? [base.slice(0, -3) + ".ts", base.slice(0, -3) + ".tsx"]
          : base.endsWith(".mjs")
            ? [base.slice(0, -4) + ".mts"]
            : base.endsWith(".cjs")
              ? [base.slice(0, -4) + ".cts"]
              : []),
      ];
      const target: string | undefined = candidates
        .map((candidate: string): string | undefined => lower.get(candidate.toLowerCase()))
        .find((candidate: string | undefined): boolean => candidate !== undefined);
      if (target !== undefined) targets.push(target);
      else if (!fs.existsSync(path.join(folder, base)))
        broken.push(`${file} imports ${specifier}`);
    }
    imports.set(file, targets);
  }
  const result: IUnusedFiles = classifyUnusedFiles(
    [...sources.keys()].sort((a: string, b: string): number => (a < b ? -1 : 1)),
    imports,
    [...manifest.entries, ...manifest.bins].map(
      (entry: string): string => `src/${entry}`,
    ),
  );
  const removed: string[] = [...result.deleted, ...result.leaving];
  const bytes: number = removed.reduce(
    (sum: number, file: string): number => sum + fs.statSync(path.join(folder, file)).size,
    0,
  );

  console.log(
    `\n== packages/${name}: delete ${result.deleted.length}, tests and fixtures leaving ${result.leaving.length}, ${(bytes / 1048576).toFixed(2)} MiB`,
  );
  for (const file of removed) console.log(`packages/${name}/${file}`);
  for (const line of broken)
    console.log(`broken import: packages/${name}/${line}`);
  if (!apply || broken.length !== 0) return broken.length === 0 ? 0 : 1;
  for (const file of removed) {
    fs.rmSync(path.join(folder, file));
    // Remove the folders the deletion empties, up to src.
    for (
      let directory: string = path.dirname(path.join(folder, file));
      directory !== path.join(folder, "src") &&
        fs.readdirSync(directory).length === 0;
      directory = path.dirname(directory)
    )
      fs.rmdirSync(directory);
  }
  console.log(`deleted ${removed.length} files`);
  return broken.length === 0 ? 0 : 1;
}
