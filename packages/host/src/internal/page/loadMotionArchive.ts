import { mkdir, readFile, writeFile } from "node:fs/promises";
import * as path from "node:path";

import { hashText } from "../file/hashText";
import { readErrorCode } from "../file/readErrorCode";
import type { IMotionArchive } from "./IMotionArchive";
import { decodeMotionArchive } from "./decodeMotionArchive";
import { encodeMotionArchive } from "./encodeMotionArchive";
import { runMotionBundle } from "./runMotionBundle";

/**
 * Bind each result to the complete compiled input, runtime and archive format.
 * Verify the payload before reuse. Interrupted writes are cache misses.
 */
export async function loadMotionArchive(
  root: string,
  entry: string,
  bundle: string,
): Promise<IMotionArchive> {
  // Identical bundles can read different __filename and __dirname values.
  const key: string = hashText(
    `motion-v4\n${process.version}\n${process.platform}\n${process.arch}\n${JSON.stringify(entry)}\n${bundle}`,
  );
  const directory: string = path.join(
    root,
    "node_modules",
    ".cache",
    "automovie",
    "motion",
  );
  const file: string = path.join(directory, `${key}.bin`);
  try {
    const archive: Buffer = await readFile(file);
    const body: Buffer | undefined = decodeMotionArchive(
      key,
      archive,
      console.error,
    );
    if (body !== undefined) return { key, cache: "hit", bytes: body };
  } catch (error) {
    if (readErrorCode(error) !== "ENOENT") throw error;
  }
  const messages: string[] = [];
  const bytes: Buffer = await runMotionBundle(
    entry,
    bundle,
    (line: string): void => {
      messages.push(line);
      console.error(line);
    },
  );
  await mkdir(directory, { recursive: true });
  await writeFile(file, encodeMotionArchive(key, messages.join("\n"), bytes));
  return { key, cache: "miss", bytes };
}
