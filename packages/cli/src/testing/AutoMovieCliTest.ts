import * as fs from "node:fs";
import * as path from "node:path";
import { performance } from "node:perf_hooks";

import { importProductionModule } from "../internal/production/imports/importProductionModule";

/** Node host that runs a production's exported test functions. */
export namespace AutoMovieCliTest {
  /**
   * Run the production's tests: `automovie test`.
   *
   * A test is an exported function whose name starts with `test_`, in a
   * `test_*.ts` file anywhere under `test/features/`. Each selected file is
   * imported with the production's own module resolution, including
   * extensionless relative TypeScript imports, and each test is called once
   * with no arguments and awaited. Cases run one at a time, files in path
   * order and tests in name order, and print `PASS` or `FAIL` with their
   * milliseconds, then the totals.
   *
   * `args` selects files by basename, as {@link select} describes.
   *
   * @param root The production directory.
   * @param args The arguments after `automovie test`.
   * @returns 0 when every selected test passed, 1 when a test failed or a
   *   selected file failed to import. Failures print with their errors on
   *   standard error.
   * @throws If `test/features/` holds no test file, the selection is invalid
   *   or matches nothing, or the selected files export no test function. Add
   *   a test or correct the selection.
   */
  export async function run(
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
   * Select test file basenames by substring, without importing any of them.
   *
   * `--include <term...>` and `--exclude <term...>` may repeat, and each also
   * takes one `--include=<term>` or `--exclude=<term>` form. A file is
   * selected when its basename contains any include term, or no include term
   * is given, and no exclude term.
   *
   * @param args The selection arguments.
   * @param names Discovered test file basenames, such as `test_walk.ts`.
   * @returns The selected basenames. Duplicate basenames share a selection.
   * @throws If an option has no term or a term starts with a hyphen, a
   *   positional token appears outside an option, a term matches no name, or
   *   the selection is empty.
   */
  export function select(
    args: readonly string[],
    names: readonly string[],
  ): Set<string> {
    const selection: { include: string[]; exclude: string[] } = {
      include: [],
      exclude: [],
    };
    let group: "include" | "exclude" | undefined;
    let count: number = 0;

    // Refuse an option occurrence that collected no terms.
    function finishGroup(): void {
      if (group !== undefined && count === 0)
        throw new Error(`--${group} requires at least one nonblank term.`);
    }

    // Keep each supplied substring after checking the option grammar.
    function append(key: "include" | "exclude", value: string): void {
      if (value.trim().length === 0 || value.startsWith("-"))
        throw new Error(
          `--${key} requires a nonblank term, not ${JSON.stringify(value)}.`,
        );
      selection[key].push(value);
    }

    for (const argument of args) {
      if (argument.startsWith("-")) {
        finishGroup();
        const option: RegExpExecArray | null =
          /^--(include|exclude)(?:=([\s\S]*))?$/u.exec(argument);
        if (option === null)
          throw new Error(`Unexpected argument ${JSON.stringify(argument)}.`);
        const key: "include" | "exclude" = option[1] as "include" | "exclude";
        if (option[2] !== undefined) {
          append(key, option[2]);
          group = undefined;
        } else {
          group = key;
          count = 0;
        }
      } else {
        if (group === undefined)
          throw new Error(`Unexpected argument ${JSON.stringify(argument)}.`);
        append(group, argument);
        ++count;
      }
    }
    finishGroup();

    for (const key of ["include", "exclude"] as const)
      for (const term of selection[key])
        if (!names.some((name: string): boolean => name.includes(term)))
          throw new Error(
            `--${key} term ${JSON.stringify(term)} matched no test.`,
          );

    const selected: Set<string> = new Set(
      names.filter(
        (name: string): boolean =>
          (selection.include.length === 0 ||
            selection.include.some((term: string): boolean =>
              name.includes(term),
            )) &&
          selection.exclude.every(
            (term: string): boolean => !name.includes(term),
          ),
      ),
    );
    if (selected.size === 0)
      throw new Error("The test selection matched nothing.");
    return selected;
  }
}

/*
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

/*
 * A thrown value's stack or message, or its string form when it is no Error.
 */
function describe(error: unknown): string {
  return error instanceof Error
    ? (error.stack ?? error.message)
    : String(error);
}

/*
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
