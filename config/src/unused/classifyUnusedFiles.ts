import type { IUnusedFiles } from "./IUnusedFiles";

/**
 * Sorts a package's source files into those to delete and those to keep.
 *
 * Paths are relative to the package folder, as `src/...`. The roots are
 * the published SDK entries, binaries and every non-test file below
 * `src/executable/`. A file they
 * reach through imports stays. Only a `*.test.ts` file is a test, and a test
 * never keeps a file. Every other unreached file is deleted, except fixtures
 * below `src/internal/test/`, which no file needs to reach. A test or fixture
 * leaves when it imports a file that leaves.
 */
export function classifyUnusedFiles(
  files: readonly string[],
  imports: ReadonlyMap<string, readonly string[]>,
  entries: readonly string[] = ["src/index.ts"],
): IUnusedFiles {
  const isTest = (file: string): boolean => /\.test\.tsx?$/u.test(file);
  const isFixture = (file: string): boolean => file.startsWith("src/internal/test/");
  const used = new Set<string>(
    files.filter(
      (file: string): boolean =>
        !isTest(file) && (entries.includes(file) || file.startsWith("src/executable/")),
    ),
  );
  for (const file of used)
    for (const target of imports.get(file) ?? []) used.add(target);

  const deleted: string[] = files.filter(
    (file: string): boolean => !used.has(file) && !isTest(file) && !isFixture(file),
  );
  const gone = new Set<string>(deleted);
  const dependents: string[] = files.filter(
    (file: string): boolean => isTest(file) || (isFixture(file) && !used.has(file)),
  );
  for (let size: number = -1; size !== gone.size; ) {
    size = gone.size;
    for (const file of dependents)
      if ((imports.get(file) ?? []).some((target: string): boolean => gone.has(target)))
        gone.add(file);
  }
  return {
    deleted,
    leaving: dependents.filter((file: string): boolean => gone.has(file)),
  };
}
