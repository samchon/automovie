import { ImportFault } from "../fault/ImportFault";
import type { ISpan } from "./ISpan";
import { readTrueTypeInt16 } from "./readTrueTypeInt16";
import { readTrueTypeInt8 } from "./readTrueTypeInt8";
import { readTrueTypeUint16 } from "./readTrueTypeUint16";
import { readTrueTypeUint8 } from "./readTrueTypeUint8";

/**
 * Read one field that must lie inside the glyph's span.
 */
export function at(
  span: ISpan,
  offset: number,
  size: 1 | 2,
  type: "u8" | "i8" | "u16" | "i16",
): number {
  if (offset + size > span.end)
    throw new ImportFault(
      `glyf[${span.glyph}]`,
      `The outline reads byte ${offset + size - 1}, and its loca span ends at byte ${span.end}.`,
    );
  const what: string = `glyph ${span.glyph}`;
  switch (type) {
    case "u8":
      return readTrueTypeUint8(span.reader, offset, what);
    case "i8":
      return readTrueTypeInt8(span.reader, offset, what);
    case "u16":
      return readTrueTypeUint16(span.reader, offset, what);
    case "i16":
      return readTrueTypeInt16(span.reader, offset, what);
  }
}
