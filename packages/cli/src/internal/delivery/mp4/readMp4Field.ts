import type { IMp4Box } from "./IMp4Box";

/**
 * The absolute offset of a field, refusing one past the end of its box.
 */
export function readMp4Field(
  box: IMp4Box,
  offset: number,
  bytes: number,
): number {
  const at: number = box.start + offset;
  if (at + bytes > box.end)
    throw new Error("the " + box.type + " box is short");
  return at;
}
