import fs from "node:fs";
import path from "node:path";
import type { SourceFile } from "typescript/ast";
import type { Project } from "typescript/sync";

import { readWorkspaceMembers } from "../workspace/readWorkspaceMembers.ts";
import type { ISdkInventory } from "./ISdkInventory";
import type { ISdkManifest } from "./ISdkManifest";
import type { ISdkPackage } from "./ISdkPackage";
import { crossPackageImports } from "./crossPackageImports.ts";
import { inspectSdk } from "./inspectSdk.ts";
import { readSdkPackage } from "./readSdkPackage.ts";

/** Read the same package entry contracts before and after declaration emission. */
export function inspectSdkPackages(
  project: Project,
  root: string,
  built: boolean,
  inventory: boolean,
): string[] {
  const problems: string[] = [];
  const published = new Map<string, ISdkManifest>();
  for (const member of readWorkspaceMembers(root, published)) {
    if (member.private) continue;
    const { folder } = member;
    const directory: string = path.join(root, folder);
    const manifest: ISdkPackage = readSdkPackage(built, published.get(folder)!);
    for (const file of manifest.data)
      if (
        fs.globSync(file.replace("*", "**/*"), { cwd: directory }).length ===
        0
      )
        problems.push(`${folder} exports ${file}, which does not exist`);
    const report: ISdkInventory = inspectSdk(
      project,
      path.join(directory, built ? "lib" : "src"),
      manifest.entries,
      manifest.bins,
      manifest.files,
    );
    console.log(
      `${manifest.name}: ${report.publicFiles} public files, ${report.rootExports} root exports, ${report.privateDeclarations.length} local declarations, ${report.internalAliases.length} internal aliases`,
    );
    if (inventory)
      for (
        const item of
        [...report.privateDeclarations, ...report.internalAliases]
      )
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
