import { playPackageCases } from "#config/internal/ledger/playPackageCases";

/**
 * Plays the case suites of the package in the working directory.
 *
 *   pnpm --filter <package> test:cases [-t <name>] [<path>] [--shard=<n>/<m>]
 *
 * The arguments are Vitest's. `CASE_LEDGER` names a folder that keeps every
 * verdict, each begun step and the reports of dead workers under the package's
 * name. Sets the exit code to 1 unless every selected case passed or was skipped.
 */
export async function playCases(args: readonly string[]): Promise<void> {
  await playPackageCases(args);
}
