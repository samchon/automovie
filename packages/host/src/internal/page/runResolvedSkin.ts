import type { IAutoMovieCompilerSkinRequest } from "@automovie/compiler";
import type { IAutoMovieModelProducts } from "@automovie/interface";
import { randomUUID } from "node:crypto";
import { open, rm, type FileHandle } from "node:fs/promises";
import * as path from "node:path";

import { readProductionLayout } from "../production/layout/readProductionLayout";
import { HUMAN_SKIN_PRODUCER } from "./HUMAN_SKIN_PRODUCER";
import type { IPageArchiveOutcome } from "./IPageArchiveOutcome";
import { acceptablePageArchiveSize } from "./acceptablePageArchiveSize";
import { loadProductionEsbuild } from "./loadProductionEsbuild";
import { runPageArchivePreparation } from "./runPageArchivePreparation";

/** Read exactly the reported object from the child before SDK verification. */
export async function runResolvedSkin(
  root: string,
  preparation: IAutoMovieModelProducts.ISkinPreparation,
  signal: AbortSignal,
  timeoutMs: number,
  stderr?: (chunk: string) => void,
): ReturnType<IAutoMovieCompilerSkinRequest["run"]> {
  const output: string = readProductionLayout(root).cache(randomUUID());
  let esbuild: ReturnType<typeof loadProductionEsbuild>;
  try {
    esbuild = loadProductionEsbuild(root);
  } catch (error) {
    return { type: "build", message: String(error) };
  }
  try {
    const report: IPageArchiveOutcome = await runPageArchivePreparation({
      root, entry: path.join(__dirname, "prepareHumanSkinArchive"),
      prepares: HUMAN_SKIN_PRODUCER.prepares,
      spec: preparation, output, esbuild, timeoutMs, signal,
      ...(stderr === undefined ? {} : { stderr }),
    });
    if (!report.success)
      return {
        type: report.type === "build" ? "build" : report.stage ?? "report",
        message: report.message,
      };
    signal.throwIfAborted();
    const file: FileHandle = await open(output, "r");
    try {
      const info = await file.stat();
      if (!info.isFile() || info.size !== report.bytes || !acceptablePageArchiveSize(info.size))
        return { type: "report", message: "Skin archive size does not match the bounded report." };
      const archive: Uint8Array<ArrayBuffer> = new Uint8Array(info.size);
      const read = await file.read(archive, 0, archive.length, 0);
      if (read.bytesRead !== archive.length)
        return { type: "report", message: "Incomplete skin archive." };
      return { identity: report.identity, archive };
    } finally {
      await file.close();
    }
  } finally {
    await rm(output, { force: true });
  }
}
