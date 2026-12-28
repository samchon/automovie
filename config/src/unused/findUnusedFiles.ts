import { sweepPackages } from "../internal/reachability/sweepPackages.ts";

/**
 * Lists, and with `--apply` deletes, the source files of the named packages
 * that neither a published SDK entry nor `src/executable/` reaches.
 *
 *   pnpm unused <package...> [--apply]
 *
 * Only a `*.test.{ts,tsx,mts,cts}` file is a test, and a test never keeps a file. Fixtures
 * below `src/internal/test/` stay unless they import a file that leaves. A
 * test or fixture that imports a deleted file leaves with it. `--apply` also
 * removes the folders the deletion empties. Sets the exit code to 1 and deletes
 * nothing when an import names no file. A file named only in a string, a
 * comment or a configuration file counts as unreached.
 */
export function findUnusedFiles(args: readonly string[]): void {
  sweepPackages(args);
}
