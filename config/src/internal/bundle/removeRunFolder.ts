import * as fs from "node:fs";

/**
 * Remove a run's folder.
 *
 * On Windows a scanner may hold a new file open for a moment. Node then waits
 * a tenth of a second longer before each of three more attempts.
 */
export function removeRunFolder(folder: string): void {
  fs.rmSync(folder, { recursive: true, force: true, maxRetries: 3 });
}
