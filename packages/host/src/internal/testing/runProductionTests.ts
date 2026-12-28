import * as path from "node:path";
import { performance } from "node:perf_hooks";

import type { AutoMovieHostTest } from "../../testing/AutoMovieHostTest";
import { checkInterruption } from "../command/checkInterruption";
import { awaitProductionLoad } from "../production/imports/awaitProductionLoad";
import { importProductionModule } from "../production/imports/importProductionModule";
import { listProductionTestFiles } from "./listProductionTestFiles";

/**
 * Run the cases of the selected test files.
 *
 * A case is an exported function named `test` and then `_` or a capital
 * letter. A selected file that does not load or holds no case is a failure
 * under the file's path, so a misspelled case never passes unseen.
 *
 * @throws When the run is aborted. The case that was running is not reported.
 */
export async function runProductionTests(
  root: string,
  options: AutoMovieHostTest.IOptions,
): Promise<AutoMovieHostTest.IReport> {
  const { signal }: AutoMovieHostTest.IOptions = options;
  const files: string[] = listProductionTestFiles(root);
  const selected: ReadonlySet<string> = options.select(
    files.map((file: string): string => path.basename(file)),
  );

  const started: number = performance.now();
  const failures: AutoMovieHostTest.IReport["failures"] = [];
  let executed: number = 0;
  function failFile(file: string, error: unknown): void {
    ++executed;
    failures.push({ name: file, error });
    options.observe?.({ name: file, failed: true, duration: null });
  }
  for (const file of files) {
    if (!selected.has(path.basename(file))) continue;
    let exports: Record<string, unknown>;
    try {
      exports = await importProductionModule<Record<string, unknown>>(
        root,
        path.join(root, file),
        undefined,
        signal,
      );
    } catch (error) {
      signal?.throwIfAborted();
      failFile(file, error);
      continue;
    }
    // A module namespace is external input: only exported functions are cases.
    const cases: [string, unknown][] = Object.entries(exports).filter(
      ([name, value]: [string, unknown]): boolean =>
        typeof value === "function" && /^test[_\p{Lu}]/u.test(name),
    );
    if (cases.length === 0)
      failFile(
        file,
        new Error(
          `${file} exports no test. Name a case test_ or test with a capital letter after it.`,
        ),
      );
    for (const [name, value] of cases) {
      ++executed;
      const begin: number = performance.now();
      let failed: boolean = false;
      try {
        await awaitProductionLoad(
          signal,
          async (): Promise<unknown> => (value as () => unknown)(),
        );
      } catch (error) {
        signal?.throwIfAborted();
        failed = true;
        failures.push({ name, error });
      }
      options.observe?.({ name, failed, duration: performance.now() - begin });
      await checkInterruption(signal);
    }
  }
  return { executed, failures, elapsed: performance.now() - started };
}
