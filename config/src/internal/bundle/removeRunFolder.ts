import * as fs from "node:fs";

/** Remove a run's folder, which a scanner may still hold open for a moment. */
export function removeRunFolder(folder: string): Promise<void> {
  return fs.promises.rm(folder, {
    recursive: true,
    force: true,
    maxRetries: 3,
  });
}
