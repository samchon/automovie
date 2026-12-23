import { reportSatisfiedLines } from "#config/internal/statements/reportSatisfiedLines";

/**
 * Prints every `##` section below a package's statement folder that does not
 * end with `- satisfied: true`, then their number.
 *
 * Sets the exit code to 1 when there is one, or when the folder holds no
 * Markdown file. Throws when the folder is missing.
 */
export function checkSatisfiedLines(folder: string): void {
  reportSatisfiedLines(folder);
}
