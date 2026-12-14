import { mkdir, readFile, writeFile } from "node:fs/promises";
import * as path from "node:path";

import { hashBytes } from "../file/hashBytes";
import { hashText } from "../file/hashText";
import { readErrorCode } from "../file/readErrorCode";
import type { IMotionArchive } from "./IMotionArchive";
import { runMotionWorker } from "./runMotionWorker";

/**
 * Bind each result to the complete compiled input, runtime and archive format.
 * Verify the payload before reuse. Interrupted writes are cache misses.
 */
export async function loadMotionArchive(
  root: string,
  bundle: string,
): Promise<IMotionArchive> {
  const key: string = hashText(`motion-v2\n${process.version}\n${process.platform}\n${process.arch}\n${bundle}`);
  const directory: string = path.join(root, "node_modules", ".cache", "automovie", "motion");
  const file: string = path.join(directory, `${key}.bin`);
  try {
    const archive: Buffer = await readFile(file);
    const body: Buffer = archive.subarray(64);
    if (archive.toString("ascii", 0, 64) === hashBytes(body))
      return { key, cache: "hit", bytes: body };
  } catch (error) {
    if (readErrorCode(error) !== "ENOENT") throw error;
  }
  const bytes: Buffer = await runMotionWorker(bundle);
  await mkdir(directory, { recursive: true });
  await writeFile(file, Buffer.concat([Buffer.from(hashBytes(bytes)), bytes]));
  return { key, cache: "miss", bytes };
}
