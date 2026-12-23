import * as fs from "node:fs/promises";

import { readErrorCode } from "../../file/readErrorCode";

/** Read a JSON record with its bytes, or say that it is missing or damaged. */
export async function readProductionCheckRecord(
  file: string,
): Promise<
  { readonly bytes: Buffer; readonly value: unknown } | "missing" | "damaged"
> {
  let bytes: Buffer;
  try {
    bytes = await fs.readFile(file);
  } catch (error) {
    if (readErrorCode(error) === "ENOENT") return "missing";
    throw error;
  }
  try {
    return { bytes, value: JSON.parse(bytes.toString("utf8")) as unknown };
  } catch (error) {
    if (error instanceof SyntaxError) return "damaged";
    throw error;
  }
}
