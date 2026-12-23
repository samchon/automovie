import { formatCount } from "../text/formatCount";
import type { ITableRecord } from "./ITableRecord";
import type { ITrueTypeBytes } from "./ITrueTypeBytes";
import type { ITrueTypeTables } from "./ITrueTypeTables";
import { openTrueTypeBytes } from "./openTrueTypeBytes";
import { readTrueTypeTag } from "./readTrueTypeTag";
import { readTrueTypeUint16 } from "./readTrueTypeUint16";
import { readTrueTypeUint32 } from "./readTrueTypeUint32";
import { requireTrueTypeSpan } from "./requireTrueTypeSpan";
import { sliceTrueTypeBytes } from "./sliceTrueTypeBytes";

/** Read the table directory of a font with TrueType outlines. */
export function readTrueTypeTables(bytes: Uint8Array): ITrueTypeTables {
  const reader: ITrueTypeBytes = openTrueTypeBytes(bytes);
  const version: number = readTrueTypeUint32(reader, 0, "sfnt header");
  const tag: string = readTrueTypeTag(reader, 0, "sfnt header");
  if (tag === "OTTO")
    throw new Error(
      "The font has CFF outlines (sfnt version OTTO); only TrueType outlines are supported",
    );
  if (tag === "ttcf")
    throw new Error(
      "The bytes are a font collection (ttcf); supply one TrueType font",
    );
  if (tag === "wOFF")
    throw new Error(
      "The bytes are a WOFF font; supply the uncompressed TrueType font",
    );
  if (tag === "wOF2")
    throw new Error(
      "The bytes are a WOFF2 font; supply the uncompressed TrueType font",
    );
  if (version !== 0x00010000 && tag !== "true")
    throw new Error(
      `The bytes are not a TrueType font: sfnt version 0x${version.toString(16).padStart(8, "0")}`,
    );

  // The table directory; every record must lie inside the bytes.
  const count: number = readTrueTypeUint16(reader, 4, "sfnt header");
  const tables: Map<string, ITableRecord> = new Map();
  for (let index: number = 0; index < count; ++index) {
    const record: number = 12 + index * 16;
    const name: string = readTrueTypeTag(reader, record, "table record");
    const offset: number = readTrueTypeUint32(
      reader,
      record + 8,
      "table record",
    );
    const length: number = readTrueTypeUint32(
      reader,
      record + 12,
      "table record",
    );
    requireTrueTypeSpan(reader, offset, length, `table "${name}"`);
    tables.set(name, { offset, length });
  }
  return { reader, records: tables, open: table };

  function table(name: string, minimum: number): ITrueTypeBytes {
    const found: ITableRecord = tables.get(name)!;
    if (found.length < minimum)
      throw new Error(
        `TrueType table "${name}" is ${formatCount(found.length, "byte")} and requires at least ${minimum}`,
      );
    return sliceTrueTypeBytes(
      reader,
      found.offset,
      found.length,
      `"${name}" table`,
    );
  }
}
