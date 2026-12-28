import type { IAutoMovieCompilerJobRequest } from "@automovie/compiler";
import { open, rm, type FileHandle } from "node:fs/promises";

import type { IPageArchiveOutcome } from "./IPageArchiveOutcome";
import type { IPageArchivePreparationProps } from "./IPageArchivePreparationProps";
import type { IPageArchiveProgram } from "./IPageArchiveProgram";
import { RESOLVED_ARCHIVE_ENTRY } from "./RESOLVED_ARCHIVE_ENTRY";
import { acceptablePageArchiveSize } from "./acceptablePageArchiveSize";
import { runPageArchivePreparation } from "./runPageArchivePreparation";

/**
 * Make the archive of a resolved input in a child, and read exactly what the child reports.
 *
 * @param bundle The bundled program of the child. Why there is none is the answer then.
 */
export async function runResolvedArchive(
  bundle: IPageArchiveProgram["bundle"],
  producer: string,
  preparation: unknown,
  options: Pick<
    IPageArchivePreparationProps,
    "output" | "scriptFile" | "signal" | "stages" | "stderr" | "timeoutMs"
  >,
): ReturnType<IAutoMovieCompilerJobRequest["run"]> {
  if (!bundle.success) return { stage: "build", message: bundle.message };
  const { output, signal } = options;
  try {
    const report: IPageArchiveOutcome = await runPageArchivePreparation({
      ...options,
      root: bundle.root,
      entry: RESOLVED_ARCHIVE_ENTRY,
      spec: { producer, preparation },
      esbuild: bundle.esbuild,
      script: bundle.script,
    });
    if (!report.success)
      return {
        stage: report.type === "build" ? "build" : (report.stage ?? "report"),
        message: report.message,
      };
    signal?.throwIfAborted();
    const file: FileHandle = await open(output, "r");
    try {
      const info = await file.stat();
      if (
        !info.isFile() ||
        info.size !== report.bytes ||
        !acceptablePageArchiveSize(info.size)
      )
        return { stage: "report", message: "The size of the archive does not match the bounded report." };
      const bytes: Uint8Array<ArrayBuffer> = new Uint8Array(info.size);
      const read = await file.read(bytes, 0, bytes.length, 0);
      if (read.bytesRead !== bytes.length)
        return { stage: "report", message: "The archive is incomplete." };
      return { identity: report.identity, bytes };
    } finally {
      await file.close();
    }
  } finally {
    await rm(output, { force: true });
  }
}
