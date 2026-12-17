import type { ITrueTypeBytes } from "./ITrueTypeBytes";
import { requireTrueTypeSpan } from "./requireTrueTypeSpan";

/**
 * Four-byte tag read as ASCII, such as a table name or an `sfnt` version tag.
 */
export function readTrueTypeTag(
  source: ITrueTypeBytes,
  offset: number,
  what: string,
): string {
  requireTrueTypeSpan(source, offset, 4, what);
  const view: DataView = source.view;
  return String.fromCharCode(
    view.getUint8(offset),
    view.getUint8(offset + 1),
    view.getUint8(offset + 2),
    view.getUint8(offset + 3),
  );
}
