import type { IUnusedFiles } from "./IUnusedFiles";

/**
 * Sorts a package's source files into those to delete and those to keep.
 *
 * Paths are relative to the package folder, as `src/...`. The roots are
 * `src/index.ts` and every non-test file below `src/executable/`; a file they
 * reach through imports stays. Only a `*.test.ts` file is a test, and a test
 * never keeps a file. Fixtures below `src/internal/test/` stay without being
 * reached, and so does every file such a fixture imports. Every other
 * unreached file is deleted, and a test leaves when it imports a deleted file
 * or a leaving test.
 */
export function classifyUnusedFiles(
  files: readonly string[],
  imports: ReadonlyMap<string, readonly string[]>,
): IUnusedFiles {
  const isTest = (file: string): boolean => /\.test\.tsx?$/u.test(file);
  const isFixture = (file: string): boolean => file.startsWith("src/internal/test/");
  const used = new Set<string>(
    files.filter(
      (file: string): boolean =>
        !isTest(file) && (file === "src/index.ts" || file.startsWith("src/executable/")),
    ),
  );
  for (const file of used)
    for (const target of imports.get(file) ?? []) used.add(target);
  // A kept fixture must still compile, so what it imports stays too.
  const held = new Set<string>(
    files.filter((file: string): boolean => isFixture(file) && !isTest(file) && !used.has(file)),
  );
  for (const file of held)
    for (const target of imports.get(file) ?? []) if (!used.has(target)) held.add(target);

  const deleted: string[] = files.filter(
    (file: string): boolean => !used.has(file) && !held.has(file) && !isTest(file),
  );
  const gone = new Set<string>(deleted);
  const tests: string[] = files.filter(isTest);
  for (let size: number = -1; size !== gone.size; ) {
    size = gone.size;
    for (const test of tests)
      if ((imports.get(test) ?? []).some((target: string): boolean => gone.has(target)))
        gone.add(test);
  }
  return {
    deleted,
    leaving: tests.filter((test: string): boolean => gone.has(test)),
    held: files.filter((file: string): boolean => held.has(file) && !isFixture(file) && !isTest(file)),
  };
}
