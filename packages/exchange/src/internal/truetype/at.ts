import { ImportFault } from "../fault/ImportFault";
import { formatCount } from "../text/formatCount";
import type { ISpan } from "./ISpan";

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
  if (
    !Number.isSafeInteger(offset) ||
    offset < 0 ||
    offset + size > span.reader.bytes.byteLength
  )
    throw new ImportFault(
      span.reader.name,
      `The glyph ${span.glyph} at byte ${offset} with length ${size} lies outside the ${formatCount(span.reader.bytes.byteLength, "byte")}.`,
    );
  switch (type) {
    case "u8":
      return span.reader.view.getUint8(offset);
    case "i8":
      return span.reader.view.getInt8(offset);
    case "u16":
      return span.reader.view.getUint16(offset, false);
    case "i16":
      return span.reader.view.getInt16(offset, false);
  }
}
