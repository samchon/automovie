import { runProductionTests } from "../internal/testing/runProductionTests";
import { selectProductionTestFiles } from "../internal/testing/selectProductionTestFiles";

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
    return runProductionTests(root, args);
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
    return selectProductionTestFiles(args, names);
  }
}
