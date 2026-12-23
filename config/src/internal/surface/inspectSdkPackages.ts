import fs from "node:fs";
import path from "node:path";
import type { SourceFile } from "typescript/ast";
import type { Project } from "typescript/sync";

import type { ISdkInventory } from "./ISdkInventory";
import type { ISdkPackage } from "./ISdkPackage";
import { crossPackageImports } from "./crossPackageImports.ts";
import { inspectSdk } from "./inspectSdk.ts";
import { readSdkPackage } from "./readSdkPackage.ts";

/** Read the same package entry contracts before and after declaration emission. */
export function inspectSdkPackages(project: Project, root: string, built: boolean, inventory: boolean): string[] {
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
    if (inventory)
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
