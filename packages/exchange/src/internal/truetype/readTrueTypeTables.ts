import type { IAutoMovieFont } from "@automovie/interface";

import { ImportFault } from "../fault/ImportFault";
import { takePart } from "../fault/takePart";
import { formatCount } from "../text/formatCount";
import type { ITableRecord } from "./ITableRecord";
import type { ITrueTypeBytes } from "./ITrueTypeBytes";
import type { ITrueTypeTables } from "./ITrueTypeTables";
import { openTrueTypeBytes } from "./openTrueTypeBytes";
import { readTrueTypeTag } from "./readTrueTypeTag";
import { readTrueTypeUint16 } from "./readTrueTypeUint16";
import { readTrueTypeUint32 } from "./readTrueTypeUint32";

/**
 * Read the table directory of a font with TrueType outlines, or of the first font of a
 * collection. A table that runs past the end of the file keeps the bytes that are there.
 */
export function readTrueTypeTables(
  bytes: Uint8Array,
  findings: IAutoMovieFont.IFinding[],
): ITrueTypeTables {
  const reader: ITrueTypeBytes = openTrueTypeBytes(bytes);
  let start: number = 0;
  if (readTrueTypeTag(reader, 0, "sfnt header") === "ttcf") {
    const fonts: number = readTrueTypeUint32(reader, 8, "collection header");
    start = readTrueTypeUint32(reader, 12, "collection header");
    findings.push({
      path: "ttcf",
      reason: `The file is a collection of ${formatCount(fonts, "font")}. The first one was read.`,
    });
  }
  const version: number = readTrueTypeUint32(reader, start, "sfnt header");
  const tag: string = readTrueTypeTag(reader, start, "sfnt header");
  if (tag === "OTTO")
    throw new Error(
      "The font has CFF outlines (sfnt version OTTO); only TrueType outlines are supported",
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

  const count: number = readTrueTypeUint16(reader, start + 4, "sfnt header");
  const tables: Map<string, ITableRecord> = new Map();
  for (let index: number = 0; index < count; ++index) {
    const record: number = start + 12 + index * 16;
    const taken: boolean = takePart(
      findings,
      (): boolean => {
        addTable(record);
        return true;
      },
      false,
      "The directory was read up to here.",
    );
    if (!taken) break;
  }
  return { reader, records: tables, open: table };

  function addTable(record: number): void {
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
    const present: number = Math.max(
      0,
      Math.min(length, bytes.length - offset),
    );
    if (present < length)
      findings.push({
        path: name,
        reason: `The table takes ${formatCount(length, "byte")} from byte ${offset}, and the file has ${bytes.length}. ${present === 0 ? "It was left out." : `Its first ${formatCount(present, "byte")} were read.`}`,
      });
    if (present > 0 || length === 0)
      tables.set(name, { offset, length: present });
  }

  function table(name: string, minimum: number): ITrueTypeBytes {
    const found: ITableRecord = tables.get(name)!;
    if (found.length < minimum)
      throw new ImportFault(
        name,
        `The table is ${formatCount(found.length, "byte")} and needs at least ${minimum}.`,
      );
    return openTrueTypeBytes(
      bytes.subarray(found.offset, found.offset + found.length),
      name,
    );
  }
}
