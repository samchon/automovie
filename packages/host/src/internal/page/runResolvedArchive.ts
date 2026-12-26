import type { IAutoMovieCompilerJobRequest } from "@automovie/compiler";
import type * as Esbuild from "esbuild";
import { randomUUID } from "node:crypto";
import { open, rm, type FileHandle } from "node:fs/promises";
import * as path from "node:path";

import { readProductionLayout } from "../production/layout/readProductionLayout";
import type { IPageArchiveOutcome } from "./IPageArchiveOutcome";
import { acceptablePageArchiveSize } from "./acceptablePageArchiveSize";
import { loadProductionEsbuild } from "./loadProductionEsbuild";
import { runPageArchivePreparation } from "./runPageArchivePreparation";

/** Make the archive of a resolved input in a child, and read exactly what the child reports. */
export async function runResolvedArchive(
  root: string,
  producer: string,
  preparation: unknown,
  signal: AbortSignal,
  timeoutMs: number,
  stderr?: (chunk: string) => void,
  options?: {
    readonly stages?: string;
    readonly bundle?: (
      esbuild: typeof Esbuild,
      root: string,
      entry: string,
      report: string,
    ) => Promise<string>;
  },
): ReturnType<IAutoMovieCompilerJobRequest["run"]> {
  const output: string = readProductionLayout(root).cache(randomUUID());
  let esbuild: ReturnType<typeof loadProductionEsbuild>;
  try {
    esbuild = loadProductionEsbuild(root);
  } catch (error) {
    return { stage: "build", message: String(error) };
  }
  try {
    const report: IPageArchiveOutcome = await runPageArchivePreparation({
      root,
      entry: path.join(__dirname, "prepareArchive"),
      spec: { producer, preparation },
      output,
      esbuild,
      timeoutMs,
      signal,
      ...(options?.stages === undefined ? {} : { stages: options.stages }),
      ...(options?.bundle === undefined ? {} : { bundle: options.bundle }),
      ...(stderr === undefined ? {} : { stderr }),
    });
    if (!report.success)
      return {
        stage: report.type === "build" ? "build" : (report.stage ?? "report"),
        message: report.message,
      };
    signal.throwIfAborted();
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
