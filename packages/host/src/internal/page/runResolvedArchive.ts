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
  const failures: unknown[] = [];
  let refusal: IAutoMovieCompilerJobRequest.IFailure | undefined;
  function refused(result: IAutoMovieCompilerJobRequest.IFailure): IAutoMovieCompilerJobRequest.IFailure {
    refusal = result;
    return result;
  }
  let release: (() => void) | undefined;
  const prepare = async (): ReturnType<IAutoMovieCompilerJobRequest["run"]> => {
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
      return refused({
        stage: report.type === "build" ? "build" : (report.stage ?? "report"),
        message: report.message,
      });
    signal?.throwIfAborted();
    const file: FileHandle = await open(output, "r");
    try {
      const info = await file.stat();
      if (
        !info.isFile() ||
        info.size !== report.bytes ||
        !acceptablePageArchiveSize(info.size)
      )
        return refused({ stage: "report", message: "The size of the archive does not match the bounded report." });
      release = trial?.reserve(info.size);
      trial?.debit("traversed", info.size);
      trial?.checkpoint?.("resolved archive payload");
      const bytes: Uint8Array<ArrayBuffer> = new Uint8Array(info.size);
      let offset = 0;
      while (offset < bytes.length) {
        signal?.throwIfAborted();
        trial?.debit("operations");
        trial?.checkpoint?.("resolved archive read");
        const { bytesRead } = await file.read(bytes, offset, bytes.length - offset, offset);
        if (bytesRead === 0)
          return refused({ stage: "report", message: "The archive is incomplete." });
        offset += bytesRead;
      }
      signal?.throwIfAborted();
      const after = await file.stat();
      if (after.size !== info.size || after.ctimeMs !== info.ctimeMs || after.mtimeMs !== info.mtimeMs)
        return refused({ stage: "report", message: "The archive changed during delivery." });
      return { identity: report.identity, bytes };
    } finally {
      await file.close().catch((error: unknown) => { failures.push(error); });
    }
  };
  let result: Awaited<ReturnType<IAutoMovieCompilerJobRequest["run"]>> | undefined;
  try {
    result = await prepare();
  } catch (error) {
    failures.unshift(error);
  }
  await rm(output, { force: true }).catch((error: unknown) => { failures.push(error); });
  try {
    release?.();
  } catch (error) {
    failures.push(error);
  }
  if (failures.length && refusal) failures.unshift(refusal);
  if (failures.length > 1)
    throw new AggregateError(failures, "Resolved archive settlement failed.", { cause: failures[0] });
  if (failures.length) throw failures[0];
  return result!;
}
