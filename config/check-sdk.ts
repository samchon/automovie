import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import type { SourceFile } from "typescript/unstable/ast";
import { API, type Project, type Snapshot } from "typescript/unstable/sync";

import type { ISdkInventory } from "./src/sdk/ISdkInventory.ts";
import { crossPackageImports } from "./src/sdk/crossPackageImports.ts";
import { inspectSdk } from "./src/sdk/inspectSdk.ts";
import type { ISdkPackage } from "./src/sdk/ISdkPackage.ts";
import { readSdkPackage } from "./src/sdk/readSdkPackage.ts";

/** Read the same package entry contracts before and after declaration emission. */
function inspectRepository(project: Project, root: string, built: boolean): string[] {
  const problems: string[] = [];
  const packages: string = path.join(root, "packages");
  for (const folder of fs.readdirSync(packages)) {
    const directory: string = path.join(packages, folder);
    const manifestFile: string = path.join(directory, "package.json");
    const manifest: ISdkPackage | null = readSdkPackage(
      folder,
      built,
      fs.existsSync(manifestFile)
        ? fs.readFileSync(manifestFile, "utf8")
        : fs.readdirSync(directory, { withFileTypes: true }),
    );
    if (manifest === null) continue;
    const report: ISdkInventory = inspectSdk(
      project, path.join(directory, built ? "lib" : "src"), manifest.entries, manifest.bins, manifest.files,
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
  const snapshot: Snapshot = api.createSnapshot({ openProjects: [config] });
  try {
    const project: Project | undefined = snapshot.getConfiguredProject(config);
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
