import fs from "node:fs";
import path from "node:path";
import { isStringLiteralLikeNode, type SourceFile } from "typescript/unstable/ast";
import { API, type Project, type Snapshot } from "typescript/unstable/sync";

import { readSdkPackage } from "./src/sdk/readSdkPackage.ts";
import type { IUnusedFiles } from "./src/unused/IUnusedFiles.ts";
import { classifyUnusedFiles } from "./src/unused/classifyUnusedFiles.ts";

/**
 * Lists, and with `--apply` deletes, the source files of the named packages
 * that neither a published SDK entry nor `src/executable/` reaches.
 *
 *   pnpm unused <package...> [--apply]
 *
 * Only a `*.test.ts` file is a test, and a test never keeps a file. Fixtures
 * below `src/internal/test/` stay unless they import a file that leaves. A
 * test or fixture that imports a deleted file leaves with it. `--apply` also
 * removes the folders the deletion empties. Exits with 1 when an import names
 * no file. Run it after a liquidation or any change that removes callers; see
 * `config/src/unused/README.md`.
 */
function findUnusedFiles(project: Project, root: string, name: string, apply: boolean): number {
  const folder: string = path.join(root, "packages", name);
  const manifest = readSdkPackage(name, false, fs.readFileSync(path.join(folder, "package.json"), "utf8"));
  if (manifest === null) throw new Error(`No SDK manifest for ${name}`);
  const sources = new Map<string, SourceFile>();
  for (const file of project.program.getSourceFileNames()) {
    const relative: string = path.relative(folder, file).split(path.sep).join("/");
    if (relative.startsWith("src/")) sources.set(relative, project.program.getSourceFile(file)!);
  }
  const lower = new Map<string, string>([...sources.keys()].map((file: string): [string, string] => [file.toLowerCase(), file]));
  const imports = new Map<string, string[]>();
  const broken: string[] = [];
  for (const [file, source] of sources) {
    const targets: string[] = [];
    for (const node of source.imports) {
      if (!isStringLiteralLikeNode(node)) continue;
      const specifier: string = node.text;
      if (specifier === manifest.name) targets.push("src/index.ts");
      if (!specifier.startsWith(".")) continue;
      const base: string = path.posix.join(path.posix.dirname(file), specifier);
      const target: string | undefined = [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`, base.replace(/\.js$/u, ".ts")]
        .map((candidate: string): string | undefined => lower.get(candidate.toLowerCase()))
        .find((candidate: string | undefined): boolean => candidate !== undefined);
      if (target !== undefined) targets.push(target);
      else if (!fs.existsSync(path.join(folder, base))) broken.push(`${file} imports ${specifier}`);
    }
    imports.set(file, targets);
  }
  const result: IUnusedFiles = classifyUnusedFiles(
    [...sources.keys()].sort(),
    imports,
    [...manifest.entries, ...manifest.bins].map((entry) => `src/${entry}`),
  );
  const removed: string[] = [...result.deleted, ...result.leaving];
  const bytes: number = removed.reduce((sum: number, file: string): number => sum + fs.statSync(path.join(folder, file)).size, 0);

  console.log(`\n== packages/${name}: delete ${result.deleted.length}, tests and fixtures leaving ${result.leaving.length}, ${(bytes / 1048576).toFixed(2)} MiB`);
  for (const file of removed) console.log(`packages/${name}/${file}`);
  for (const line of broken) console.log(`broken import: packages/${name}/${line}`);
  if (!apply) return broken.length === 0 ? 0 : 1;
  for (const file of removed) {
    fs.rmSync(path.join(folder, file));
    // Remove the folders the deletion empties, up to src.
    for (let directory: string = path.dirname(path.join(folder, file)); directory !== path.join(folder, "src") && fs.readdirSync(directory).length === 0; directory = path.dirname(directory))
      fs.rmdirSync(directory);
  }
  console.log(`deleted ${removed.length} files`);
  return broken.length === 0 ? 0 : 1;
}

const root: string = process.cwd();
const apply: boolean = process.argv.includes("--apply");
const names: string[] = process.argv.slice(2).filter((arg: string): boolean => !arg.startsWith("--"));
if (names.length === 0) {
  console.error("Name at least one package folder below packages/.");
  process.exit(2);
}
const config: string = path.join(root, "config", "tsconfig.sdk.json");
const api: API = new API({ cwd: root });
try {
  const snapshot: Snapshot = api.createSnapshot({ openProjects: [config] });
  try {
    const project: Project | undefined = snapshot.getConfiguredProject(config);
    if (project === undefined) throw new Error(`Could not open ${config}`);
    let code: number = 0;
    for (const name of names) code = Math.max(code, findUnusedFiles(project, root, name, apply));
    process.exitCode = code;
  } finally {
    snapshot.dispose();
  }
} finally {
  api.close();
}
