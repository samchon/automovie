import type { IMp4Box } from "./IMp4Box";
import { readMp4Children } from "./readMp4Children";

/**
 * Select the one optional child of a type, refusing repetition; `undefined`
 * when it is absent.
 */
export function readMp4OnlyChild(
  buffer: Buffer,
  parent: IMp4Box,
  type: string,
  optional: true,
): IMp4Box | undefined;

/**
 * Select the one required child of a type, refusing absence and repetition.
 */
export function readMp4OnlyChild(
  buffer: Buffer,
  parent: IMp4Box,
  type: string,
): IMp4Box;

/**
 * Select the one child of a type, refusing repetition, and absence unless
 * optional.
 */
export function readMp4OnlyChild(
  buffer: Buffer,
  parent: IMp4Box,
  type: string,
  optional?: true,
): IMp4Box | undefined {
  const found: IMp4Box[] = (parent.children ?? readMp4Children(
    buffer,
    parent.start,
    parent.end,
  )).filter((box: IMp4Box): boolean => box.type === type);
  if (found.length > 1) throw new Error("repeated " + type + " box");
  if (found[0] === undefined && optional !== true)
    throw new Error("missing " + type + " box");
  return found[0];
}
