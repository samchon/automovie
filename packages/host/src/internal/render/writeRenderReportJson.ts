import * as fs from "node:fs/promises";

import { createJsonPieces } from "./createJsonPieces";

/**
 * Write a JSON document with two-space indentation, or as compact JSON in
 * pieces when the serialized text exceeds V8's string length limit.
 */
export async function writeRenderReportJson(
  file: string,
  value: unknown,
): Promise<void> {
  try {
    await fs.writeFile(file, JSON.stringify(value, null, 2) + "\n");
    return;
  } catch (error: unknown) {
    if (!(error instanceof RangeError)) throw error;
  }
  const next: () => string | null = createJsonPieces(value, PIECE);
  const handle: fs.FileHandle = await fs.open(file, "w");
  try {
    for (let piece: string | null; (piece = next()) !== null; )
      await handle.appendFile(piece);
    await handle.appendFile("\n");
  } finally {
    await handle.close();
  }
}

/** Characters that go to the disk at once. */
const PIECE: number = 65_536;
