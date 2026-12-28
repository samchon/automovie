import { classifySource } from "../workspace/classifySource.ts";
import type { IUnusedFiles } from "./IUnusedFiles";

/**
 * Sorts a package's source files into those to delete and those to keep.
 *
 * Paths are relative to the package folder, as `src/...`. The roots are the
 * published SDK entries, binaries and every non-test file below
 * `src/executable/`. A file they reach through imports stays. `classifySource` says which file is a test, and a
 * test never keeps a file. Every other unreached file is deleted, except fixtures
 * below `src/internal/test/`, which no file needs to reach. A test or fixture
 * leaves when it imports a file that leaves.
 */
export function classifyUnusedFiles(
  files: readonly string[],
  imports: ReadonlyMap<string, readonly string[]>,
  entries: readonly string[] = ["src/index.ts"],
): IUnusedFiles {
  function isTest(file: string): boolean {
    return classifySource(file) === "test";
  }
  function isFixture(file: string): boolean {
    return classifySource(file) === "fixture";
  }
  const roots: ReadonlySet<string> = new Set(entries);
  const used: Set<string> = new Set(
    files.filter(
      (file: string): boolean =>
        !isTest(file) && (roots.has(file) || classifySource(file) === "tool"),
    ),
  );
  for (const file of used)
    for (const target of imports.get(file) ?? []) used.add(target);

  const deleted: string[] = files.filter(
    (file: string): boolean => !used.has(file) && !isTest(file) && !isFixture(file),
  );
  const gone: Set<string> = new Set(deleted);
  const dependents: string[] = files.filter(
    (file: string): boolean => isTest(file) || (isFixture(file) && !used.has(file)),
  );
  const importers: Map<string, string[]> = new Map();
  for (const file of dependents)
    for (const target of imports.get(file) ?? []) {
      const list: string[] | undefined = importers.get(target);
      if (list === undefined) importers.set(target, [file]);
      else list.push(file);
    }
  for (const file of gone)
    for (const importer of importers.get(file) ?? []) gone.add(importer);
  return {
    deleted,
    leaving: dependents.filter((file: string): boolean => gone.has(file)),
  };
}
