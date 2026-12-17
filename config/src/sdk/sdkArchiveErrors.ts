import { prepareSdkShipped } from "./prepareSdkShipped.ts";

/**
 * Compare the complete source and build trees with actual tar members.
 * Check the package roots separately so an exclusion of the whole tree
 * cannot make two empty inventories agree.
 */
export function sdkArchiveErrors(
  files: readonly string[],
  disk: readonly string[],
  archive: readonly string[],
): string[] {
  const expected = new Set(disk.filter(prepareSdkShipped(files)));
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
  const actual = new Set<string>();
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
  return errors.sort((a, b) => a < b ? -1 : a > b ? 1 : 0);
}
