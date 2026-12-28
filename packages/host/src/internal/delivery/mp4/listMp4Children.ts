import type { IMp4Box } from "./IMp4Box";
import { readMp4Children } from "./readMp4Children";

/**
 * The child boxes of a box, decoded the first time that a reader asks for one
 * and kept with it, since each field of a container is asked for by its type.
 */
export function listMp4Children(
  buffer: Buffer,
  parent: IMp4Box,
): readonly IMp4Box[] {
  parent.children ??= readMp4Children(buffer, parent.start, parent.end);
  return parent.children;
}
