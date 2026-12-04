import * as fs from "node:fs";
import * as path from "node:path";
import { performance } from "node:perf_hooks";
import { importProductionModule } from "../production/imports/importProductionModule";
import { AutoMovieCliTest } from "../../testing/AutoMovieCliTest";

/** Load and execute the selected production test exports. */
export async function runProductionTests(
  root: string,
  args: readonly string[],
): Promise<number> {
  /*
   * Run a production's exported test functions and resolve to the exit code.
   *
   * Test files are the `test_*.ts` files anywhere under `<root>/test/features`,
   * selected by basename with `selectTestFiles` before any of them is imported.
   * Each selected file is imported natively with the production's own
   * resolution (`importProductionModule`, as `motion-take` and `physics` load
   * production modules), and every exported function whose name starts with
   * `test_` is called once with no arguments and awaited, file by file in path
   * order and export by export in name order. Elapsed time comes from the
   * monotonic `performance.now()` clock and has no acceptance threshold.
   *
   * Each case prints `PASS` or `FAIL` with its milliseconds, then the totals
   * print. A failing case or a file that fails to import is reported with its
   * error on stderr and makes the run fail; the remaining cases still run. No
   * test file, an invalid or unmatched selection, or selected files that export
   * no test function throw, so an empty suite never passes.
   */
  const location: string = path.join(root, "test", "features");
  const files: string[] = listTestFiles(location);
  if (files.length === 0)
    throw new Error(
      `No test file named test_*.ts under ${location}. Add a test before running the suite.`,
    );
  const selected: Set<string> = AutoMovieCliTest.select(
    args,
    files.map((file: string): string => path.basename(file)),
  );

  const started: number = performance.now();
  const failures: ITestFailure[] = [];
  let executed: number = 0;
  for (const file of files) {
    if (!selected.has(path.basename(file))) continue;
    let exports: Record<string, unknown>;
    try {
      exports = await importProductionModule<Record<string, unknown>>(
        root,
        path.join(location, file),
      );
    } catch (error) {
      ++executed;
      failures.push({ name: file, error });
      process.stdout.write(`FAIL ${file} (import)\n`);
      continue;
    }
    for (const [name, value] of Object.entries(exports)) {
      // A module namespace is external input: only exported functions are cases.
      if (!name.startsWith("test_") || typeof value !== "function") continue;
      ++executed;
      const begin: number = performance.now();
      let failed: boolean = false;
      try {
        await (value as () => unknown)();
      } catch (error) {
        failed = true;
        failures.push({ name, error });
      }
      process.stdout.write(
        `${failed ? "FAIL" : "PASS"} ${name} (${Math.round(performance.now() - begin)} ms)\n`,
      );
    }
  }
  if (executed === 0)
    throw new Error("The selected files exported no test functions.");

  process.stdout.write(
    `${executed - failures.length}/${executed} passed in ${Math.round(performance.now() - started)} ms\n`,
  );
  for (const failure of failures)
    process.stderr.write(`${failure.name}\n${describe(failure.error)}\n`);
  return failures.length === 0 ? 0 : 1;
}

/**
 * The `test_*.ts` files under `location`, relative to it and in code-unit
 * order, so runs list and execute cases in the same order on every platform.
 * A missing folder holds none.
 */
function listTestFiles(location: string): string[] {
  if (!fs.existsSync(location)) return [];
  return fs
    .readdirSync(location, { recursive: true, encoding: "utf8" })
    .filter((file: string): boolean => {
      const name: string = path.basename(file);
      return (
        name.startsWith("test_") &&
        name.endsWith(".ts") &&
        !name.endsWith(".d.ts")
      );
    })
    .sort((a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0));
}

/**
 * A thrown value's stack or message, or its string form when it is no Error.
 */
function describe(error: unknown): string {
  return error instanceof Error
    ? (error.stack ?? error.message)
    : String(error);
}

/**
 * One failed case or file and what it threw.
 */
interface ITestFailure {
  /*
   * The test function's name, or the file's path when its import failed.
   */
  name: string;

  /*
   * The thrown value.
   */
  error: unknown;
}
