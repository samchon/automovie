import type { IAutoMovieExportFile } from "@automovie/interface";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import { resolveExportOutput } from "./resolveExportOutput";
import { validateExportName } from "./validateExportName";

/**
 * Publish by one sibling rename. A competing writer cannot replace a
 * completed, nonempty delivery. Refusals remove only this invocation's
 * private staging tree. A process killed before the rename can leave an
 * unreferenced stage, never a partially visible destination.
 */
export async function publishExport(
  root: string,
  out: string,
  files: readonly IAutoMovieExportFile[],
  signal: AbortSignal,
): Promise<void> {
  signal.throwIfAborted();
  const names: Set<string> = new Set();
  const directories: Set<string> = new Set();
  if (!files.length) throw new Error("An export must contain a document.");
  for (const file of files) {
    let key: string = "";
    const parts: string[] = file.name.split("/");
    for (const [index, part] of parts.entries()) {
      validateExportName(part);
      key += "/" + part.normalize("NFC").toUpperCase();
      if (names.has(key))
        throw new Error(`Two files of the delivery are named ${JSON.stringify(file.name)}, whose case some file systems ignore.`);
      if (index + 1 < parts.length) directories.add(key);
      else if (directories.has(key))
        throw new Error("File and directory collision.");
    }
    names.add(key);
  }
  signal.throwIfAborted();
  const target: string = await resolveExportOutput(root, out);
  signal.throwIfAborted();
  const stage: string = await fs.mkdtemp(
    path.join(path.dirname(target), ".export-"),
  );
  try {
    for (const file of files) {
      signal.throwIfAborted();
      const location: string = path.join(stage, file.name);
      if (path.dirname(location) !== stage)
        await fs.mkdir(path.dirname(location), { recursive: true });
      await fs.writeFile(location, file.bytes, { flag: "wx", signal });
    }
    if (await resolveExportOutput(root, out) !== target)
      throw new Error("The destination changed.");
    signal.throwIfAborted();
    await fs.rename(stage, target);
  } catch (cause) {
    try {
      await fs.rm(stage, { recursive: true });
    } catch (cleanup) {
      throw new AggregateError(
        [cause, cleanup],
        "Export failed and staging cleanup did not complete.",
        { cause },
      );
    }
    throw cause;
  }
}
