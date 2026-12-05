import { runProductionTests } from "../internal/testing/runProductionTests";
import { selectProductionTestFiles } from "../internal/testing/selectProductionTestFiles";

/** Node host that runs a production's exported test functions. */
export namespace AutoMovieCliTest {
  /**
   * Run a production's exported `test_` functions.
   *
   * Discover `test_*.ts` files recursively under `test/features/`. Run cases
   * serially in file and name order. Load each file with the production's
   * module resolution. Print case durations and totals.
   *
   * Returns 1 after a test or import failure. Rejects an invalid or empty
   * selection or a selection with no test functions.
   */
  export async function run(
    root: string,
    args: readonly string[],
  ): Promise<number> {
    return runProductionTests(root, args);
  }

  /**
   * Filter discovered test basenames by substring.
   *
   * Repeat `--include` or `--exclude` with space-separated values or
   * `=<term>`. At least one include must match when given, and any exclude
   * blocks the file. Equal basenames share a selection.
   *
   * @throws For invalid arguments, unmatched terms or an empty selection.
   */
  export function select(
    args: readonly string[],
    names: readonly string[],
  ): Set<string> {
    return selectProductionTestFiles(args, names);
  }
}
