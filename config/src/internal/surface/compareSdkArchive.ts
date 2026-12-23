import { prepareSdkShipped } from "./prepareSdkShipped.ts";

/** List the differences between a package's trees and its packed files. */
export function compareSdkArchive(
  files: readonly string[],
  disk: readonly string[],
  archive: readonly string[],
): string[] {
  const expected: Set<string> = new Set(disk.filter(prepareSdkShipped(files)));
  // Both packages compile the published source tree into one JS module
  // and one declaration per input. Missing build output can otherwise be
  // absent from both the disk inventory and the tarball.
  for (const file of disk) {
    if (!expected.has(file) || !file.startsWith("src/") ||
        !file.endsWith(".ts") || file.endsWith(".d.ts")) continue;
    const stem: string = "lib/" + file.slice(4, -3);
    expected.add(stem + ".js");
    expected.add(stem + ".d.ts");
  }
  const actual: Set<string> = new Set();
  const errors: string[] = [];
  for (const file of archive) {
    if (!/^(?:src|lib)\//u.test(file) || file.endsWith("/")) continue;
    if (actual.has(file)) errors.push(`Duplicate packed file ${file}`);
    actual.add(file);
    if (!expected.has(file)) errors.push(`Unexpected packed file ${file}`);
  }
  for (const file of ["src/index.ts", "lib/index.js", "lib/index.d.ts"])
    expected.add(file);
  for (const file of expected)
    if (!actual.has(file)) errors.push(`Missing packed file ${file}`);
  return errors.sort((a: string, b: string): number => a < b ? -1 : a > b ? 1 : 0);
}
