import { reportPolicy } from "#config/internal/statements/reportPolicy";

/**
 * Prints the statements that the repository's policy refuses although the
 * Evidence checker accepts them, from the repository root.
 *
 * Reads every package with an `evidence.config.ts` in one run, because no text
 * may repeat in another package. Sets the exit code to 1 when it finds one.
 */
export async function checkPolicy(): Promise<void> {
  await reportPolicy();
}
