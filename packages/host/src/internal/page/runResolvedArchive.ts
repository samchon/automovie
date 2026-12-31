import type { IAutoMovieCompilerJobRequest } from "@automovie/compiler";
import { createHash } from "node:crypto";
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
  > & { readonly trial?: IAutoMovieCompilerJobRequest.ITrial },
): ReturnType<IAutoMovieCompilerJobRequest["run"]> {
  if (!bundle.success) return { stage: "build", message: bundle.message };
  const { trial, stages, ...request } = options;
  const { output, signal } = request;
  signal?.throwIfAborted();
  let release: (() => void) | undefined;
  try {
    trial?.debit("operations");
    const report: IPageArchiveOutcome = await runPageArchivePreparation({
      ...request,
      ...(trial && { trial }),
      // The entry lists no stage, so the whole script stands for each stage's program.
      ...(stages && {
        stages: { ...stages, whole: createHash("sha256").update(bundle.script).digest("hex") },
      }),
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
      release = trial?.reserve(info.size);
      trial?.debit("traversed", info.size);
      const bytes: Uint8Array<ArrayBuffer> = new Uint8Array(info.size);
      let offset = 0;
      while (offset < bytes.length) {
        signal?.throwIfAborted();
        trial?.debit("operations");
        const { bytesRead } = await file.read(bytes, offset, bytes.length - offset, offset);
        if (bytesRead === 0)
          return { stage: "report", message: "The archive is incomplete." };
        offset += bytesRead;
      }
      signal?.throwIfAborted();
      const after = await file.stat();
      if (after.size !== info.size || after.ctimeMs !== info.ctimeMs || after.mtimeMs !== info.mtimeMs)
        return { stage: "report", message: "The archive changed during delivery." };
      return { identity: report.identity, bytes };
    } finally {
      await file.close();
    }
  } finally {
    try {
      await rm(output, { force: true });
    } finally {
      release?.();
    }
  }
}
