import type { IMp4Box } from "./IMp4Box";
import { readMp4BoxHeader } from "./readMp4BoxHeader";

/**
 * List the child boxes inside a payload range.
 */
export function readMp4Children(
  buffer: Buffer,
  start: number,
  end: number,
): IMp4Box[] {
  const boxes: IMp4Box[] = [];
  for (let offset: number = start; offset < end; ) {
    const box: IMp4Box = readMp4BoxHeader(
      buffer.subarray(offset, Math.min(end, offset + 16)),
      end - offset,
    );
    boxes.push({
      type: box.type,
      start: offset + box.start,
      end: offset + box.end,
    });
    offset += box.end;
  }
  return boxes;
}
