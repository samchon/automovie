import * as fs from "node:fs/promises";
import * as path from "node:path";

import { readErrorCode } from "../file/readErrorCode";
import { validateExportName } from "./validateExportName";

/** Resolve a fresh child of an existing, link-free production directory. */
export async function resolveExportOutput(
  root: string,
  out: string,
): Promise<string> {
  const parts: string[] = out.split(/[\\/]/u);
  let parent: string = await fs.realpath(root);
  for (const [index, part] of parts.entries()) {
    validateExportName(part);
    const candidate: string = path.join(parent, part);
    if (index === parts.length - 1) {
      try {
        await fs.lstat(candidate);
      } catch (cause) {
        if (readErrorCode(cause) === "ENOENT") return candidate;
        throw cause;
      }
      throw new Error("The export destination already exists.");
    }
    if (
      !(await fs.lstat(candidate)).isDirectory() ||
      path.relative(candidate, await fs.realpath(candidate))
    )
      throw new Error("An export parent is linked or is not a directory.");
    parent = candidate;
  }
  throw new Error("Select a new export directory.");
}
