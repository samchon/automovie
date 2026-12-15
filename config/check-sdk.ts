import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import type { SourceFile } from "typescript/unstable/ast";
import { API, type Project, type Snapshot } from "typescript/unstable/sync";

import type { ISdkInventory } from "./src/ISdkInventory.ts";
import { crossPackageImports } from "./src/crossPackageImports.ts";
import { inspectSdk } from "./src/sdkBoundary.ts";

interface IManifest {
  name: string;
  files: string[];
  publishConfig: {
    bin?: Record<string, string>;
    exports: Record<string, string | { types?: string }>;
  };
}

/** Read the same package entry contracts before and after declaration emission. */
function inspectRepository(project: Project, root: string, built: boolean): string[] {
  const problems: string[] = [];
  const packages: string = path.join(root, "packages");
  for (const folder of fs.readdirSync(packages)) {
    const directory: string = path.join(packages, folder);
    const manifest: IManifest = JSON.parse(
      fs.readFileSync(path.join(directory, "package.json"), "utf8"),
    );
    assert.ok(manifest.publishConfig.exports["."], `${manifest.name} has no root export`);
    assert.ok(manifest.files.includes("lib"), `${manifest.name} does not ship lib`);
    const entries: string[] = [];
    for (const [key, entry] of Object.entries(manifest.publishConfig.exports)) {
      if (key === "./package.json") continue;
      assert.ok(typeof entry !== "string" && entry.types && entry.types.startsWith("./lib/"),
        `${manifest.name} ${key} needs a declaration entry`);
      const file: string = entry.types.slice("./lib/".length);
      if (key === ".") assert.equal(file, "index.d.ts");
      entries.push(built ? file : file.replace(/\.d\.ts$/u, ".ts"));
    }
    const bins: string[] = Object.values(manifest.publishConfig.bin ?? {}).map(
      (entry: string): string => path.posix.relative("lib", entry).replace(/\.js$/u, built ? ".d.ts" : ".ts"),
    );
    const report: ISdkInventory = inspectSdk(
      project, path.join(directory, built ? "lib" : "src"), entries, bins, manifest.files,
    );
    console.log(`${manifest.name}: ${report.publicFiles} public files, ${report.rootExports} root exports, ${report.privateDeclarations.length} local declarations, ${report.internalAliases.length} internal aliases`);
    if (process.argv.includes("--inventory"))
      for (const item of [...report.privateDeclarations, ...report.internalAliases])
        console.log(`  ${folder}/${item}`);
    for (const error of report.errors) problems.push(`${folder}/${error}`);
  }
  if (!built)
    for (const file of project.program.getSourceFileNames()) {
      const source: SourceFile = project.program.getSourceFile(file)!;
      problems.push(...crossPackageImports(root, source));
    }
  return problems;
}

const root: string = process.cwd();
const built: boolean = process.argv.includes("--declarations");
const config: string = path.join(root, "config", built ? "tsconfig.sdk-build.json" : "tsconfig.sdk.json");
const api: API = new API({ cwd: root });
try {
  const snapshot: Snapshot = api.updateSnapshot({ openProjects: [config] });
  try {
    const project: Project | undefined = snapshot.getProject(config);
    assert.ok(project, `Could not open ${config}`);
    const errors: string[] = inspectRepository(project, root, built);
    for (const error of errors) console.error(error);
    if (errors.length) process.exitCode = 1;
  } finally {
    snapshot.dispose();
  }
} finally {
  api.close();
}
