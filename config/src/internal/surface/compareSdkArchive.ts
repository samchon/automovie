import { minimatch } from "minimatch";

import type { ExportTarget } from "./ExportTarget";
import type { ISdkManifest } from "./ISdkManifest";
import { exportTargets } from "./exportTargets.ts";
import { prepareSdkShipped } from "./prepareSdkShipped.ts";

/**
 * List the differences between a package's trees and its packed files.
 *
 * What the package must hold comes from what it promises: each file its
 * manifest names, and one declaration for each source it publishes, with one
 * CommonJS module where the manifest names one. Missing build output can
 * otherwise be absent from both the disk inventory and the archive.
 */
export function compareSdkArchive(
  { files, publishConfig }: ISdkManifest,
  disk: readonly string[],
  archive: readonly string[],
): string[] {
  const { main, module, types, bin, exports }: ISdkManifest["publishConfig"] = publishConfig;
  const promised: string[] = [main, module, types, bin, exports].flatMap(
    (
      target: ISdkManifest["publishConfig"][keyof ISdkManifest["publishConfig"]],
    ): string[] =>
      exportTargets(target as ExportTarget | undefined),
  );
  const shipped: (file: string) => boolean = prepareSdkShipped(files);
  const expected: Set<string> = new Set(disk.filter(shipped));
  const compiled: boolean = promised.some((file: string): boolean =>
    file.endsWith(".js"),
  );
  for (const file of disk) {
    if (!expected.has(file) || !file.startsWith("src/") ||
        !file.endsWith(".ts") || file.endsWith(".d.ts")) continue;
    const stem: string = "lib/" + file.slice(4, -3);
    for (
      const output of
      compiled ? [stem + ".js", stem + ".d.ts"] : [stem + ".d.ts"]
    )
      if (shipped(output)) expected.add(output);
  }
  const actual: Set<string> = new Set();
  const errors: string[] = [];
  for (const file of archive) {
    if (file.endsWith("/")) continue;
    if (actual.has(file)) errors.push(`Duplicate packed file ${file}`);
    actual.add(file);
    if (
      /^(?:src|lib)\//u.test(file) &&
      !expected.has(file) &&
      !promised.includes(file)
    )
      errors.push(`Unexpected packed file ${file}`);
  }
  // The root's own source is published beside its declaration.
  for (const file of ["src/index.ts", ...promised]) {
    if (!file.includes("*")) expected.add(file);
    else if (
      !archive.some((name: string): boolean => minimatch(name, file.replace("*", "**/*"), { dot: true }))
    )
      errors.push(`No packed file matches ${file}`);
  }
  for (const file of expected)
    if (!actual.has(file)) errors.push(`Missing packed file ${file}`);
  return errors.sort((a: string, b: string): number =>
    a < b ? -1 : a > b ? 1 : 0,
  );
}
