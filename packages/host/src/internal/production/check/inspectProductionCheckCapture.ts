import { AutoMovieCompilerCheckJudging } from "@automovie/compiler";
import type { IAutoMovieProductionCheckCapture } from "@automovie/interface";
import * as path from "node:path";

import { createProductionCheckMediaHash } from "./createProductionCheckMediaHash";

/**
 * Judge a capture check by its record and the stills beside it.
 *
 * @param check The authored capture criterion.
 * @param record The capture writer's persisted JSON.
 * @param root The production directory resolving the record and its stills.
 * @param hashMedia Checks regular files and digests their bytes with SHA-256.
 * @returns The compiler's verdict with the exact record to reopen.
 */
export async function inspectProductionCheckCapture(
  check: IAutoMovieProductionCheckCapture,
  record: unknown,
  root: string,
  hashMedia: (file: string) => Promise<string> = createProductionCheckMediaHash(),
): Promise<AutoMovieCompilerCheckJudging.IVerdict> {
  const directory: string = path.resolve(root, path.dirname(check.record));
  const digests: Map<string, string | null> = new Map();
  const selection = AutoMovieCompilerCheckJudging.prepareCapture({ check, record });
  for (const still of selection.stills)
    digests.set(still, await digestStill(still, directory, hashMedia));
  return selection.judge(digests);
}

/**
 * Digest a still that lies beside its record, or tell with `null` that none does.
 * Keep permission and other read failures visible.
 */
async function digestStill(
  still: string,
  directory: string,
  hashMedia: (file: string) => Promise<string>,
): Promise<string | null> {
  if (!still.endsWith(".png") || still !== path.basename(still)) return null;
  const file: string = path.join(directory, still);
  try {
    return await hashMedia(file);
  } catch (error) {
    const code: string | undefined = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT" || code === "ENOTDIR" || code === "EISDIR" || code === "ERR_NOT_REGULAR_FILE")
      return null;
    throw error;
  }
}
