import { createHash } from "node:crypto";
import * as fs from "node:fs";

import { readErrorCode } from "../file/readErrorCode";

/**
 * Read the state of a file, including its resolved target and content digest.
 *
 * A file changed while its bytes are read has no settled state. Files that
 * changed at or after `before` also have none, because a file system may round
 * times by as much as two seconds (FAT).
 *
 * @param file The file to read.
 * @param before Unix milliseconds. A file changed at or after them gives `undefined`.
 * @returns `null` when the path is absent, `undefined` when unsettled, else
 *   the size, resolved target and SHA-256 of the content.
 */
export function readFileState(
  file: string,
  before: number = Infinity,
): string | null | undefined {
  let state: fs.BigIntStats;
  try {
    state = fs.statSync(file, { bigint: true });
  } catch (error) {
    if (readErrorCode(error) === "ENOENT") return null;
    throw error;
  }
  if (!state.isFile()) return undefined;
  if (Number(state.mtimeMs) >= before || Number(state.ctimeMs) >= before)
    return undefined;
  let real: string;
  let bytes: Buffer;
  try {
    real = fs.realpathSync(file);
    bytes = fs.readFileSync(file);
  } catch (error) {
    if (readErrorCode(error) === "ENOENT") return undefined;
    throw error;
  }
  let after: fs.BigIntStats;
  try {
    after = fs.statSync(file, { bigint: true });
  } catch (error) {
    if (readErrorCode(error) === "ENOENT") return undefined;
    throw error;
  }
  if (
    !after.isFile() ||
    after.dev !== state.dev || after.ino !== state.ino ||
    after.size !== state.size ||
    after.mtimeNs !== state.mtimeNs ||
    after.ctimeNs !== state.ctimeNs
  )
    return undefined;
  const digest: string = createHash("sha256").update(bytes).digest("hex");
  return `${state.size}:${real}:${digest}`;
}
