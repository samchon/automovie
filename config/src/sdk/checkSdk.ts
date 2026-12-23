import { reportSdkProblems } from "#config/internal/surface/reportSdkProblems";

/**
 * Checks the public surface of every SDK package, from the repository root.
 *
 * Reads the sources, or the emitted declarations with `--declarations`.
 * `--inventory` also lists internal aliases and local declarations. Sets the
 * exit code to 1 when it finds a problem.
 */
export function checkSdk(args: readonly string[]): void {
  reportSdkProblems(args);
}
