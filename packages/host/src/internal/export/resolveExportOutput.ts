import * as fs from "node:fs/promises";
import * as path from "node:path";

import { readErrorCode } from "../file/readErrorCode";
import { assertUnlinkedDirectory } from "../publication/assertUnlinkedDirectory";
import { validateExportName } from "./validateExportName";

/** Resolve a fresh child of an existing, link-free production directory. */
export async function resolveExportOutput(
  root: string,
  out: string,
): Promise<string> {
  const parts: string[] = out.split(/[\\/]/u);
  if (parts.length === 0) throw new Error("Select a new export directory.");
  for (const part of parts) validateExportName(part);
  const realRoot: string = await fs.realpath(root);
  const parentParts: readonly string[] = parts.slice(0, -1);
  const parent: string =
    parentParts.length === 0
      ? realRoot
      : await assertUnlinkedDirectory(path.join(realRoot, ...parentParts), {
          root: realRoot,
          create: false,
        });
  const candidate: string = path.join(parent, parts.at(-1)!);
  try {
    await fs.lstat(candidate);
  } catch (cause) {
    if (readErrorCode(cause) === "ENOENT") return candidate;
    throw cause;
  }
  throw new Error("The export destination already exists.");
}
