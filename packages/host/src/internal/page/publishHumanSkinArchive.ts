import { rename, rm } from "node:fs/promises";

/**
 * Move a fully written archive into the store, replacing any previous entry.
 *
 * `rename` within one folder is atomic, so a failed or interrupted write
 * leaves the previous complete archive available. The staged file is removed
 * when the move fails.
 */
export async function publishHumanSkinArchive(
  staged: string,
  file: string,
): Promise<void> {
  try {
    await rename(staged, file);
  } catch (error) {
    await rm(staged, { force: true });
    throw error;
  }
}
