import type { IAutoMovieFont } from "@automovie/interface";

import { takePart } from "../fault/takePart";
import { CROSS_STREAM } from "./CROSS_STREAM";
import { HORIZONTAL } from "./HORIZONTAL";
import type { ITrueTypeBytes } from "./ITrueTypeBytes";
import { MINIMUM } from "./MINIMUM";
import { OVERRIDE } from "./OVERRIDE";
import { fitTrueTypeRecords } from "./fitTrueTypeRecords";
import { readTrueTypeInt16 } from "./readTrueTypeInt16";
import { readTrueTypeUint16 } from "./readTrueTypeUint16";
import { sliceTrueTypeBytes } from "./sliceTrueTypeBytes";

/**
 * Reads horizontal `kern` format 0 values (ISO/IEC 14496-22 §5.7.4).
 *
 * Pairs use `left * 65536 + right` keys and font units. Values add until a
 * subtable overrides them. Apple version 1.0 contributes no pairs. The list ends at the
 * first subtable that leaves the table, since the next one is found by its length.
 */
export function readTrueTypeKerning(
  reader: ITrueTypeBytes,
  findings: IAutoMovieFont.IFinding[],
): Map<number, number> {
  // The Apple-format table (a 32-bit version 1.0) is not the OpenType one and
  // contributes no pairs, like a font without kerning.
  if (readTrueTypeUint16(reader, 0, "header") !== 0) return new Map();
  const tables: number = readTrueTypeUint16(reader, 2, "header");
  const pairs: Map<number, number> = new Map();
  let cursor: number = 4;
  for (let table: number = 0; table < tables; ++table) {
    const taken: boolean = takePart(
      findings,
      (): boolean => {
        addSubtable(table === tables - 1);
        return true;
      },
      false,
      "The pairs from here on were left out.",
    );
    if (!taken) break;
  }
  return pairs;

  function addSubtable(last: boolean): void {
    // The 16 bits of a length hold no more than 10920 pairs, and fonts with more state
    // it cut off. The last subtable therefore reaches to the end of the table.
    const length: number = last
      ? reader.bytes.byteLength - cursor
      : readTrueTypeUint16(reader, cursor + 2, "subtable header");
    const subtable: ITrueTypeBytes = sliceTrueTypeBytes(
      reader,
      cursor,
      length,
      "subtable",
    );
    cursor += length;
    const coverage: number = readTrueTypeUint16(subtable, 4, "subtable header");
    if (
      coverage >> 8 !== 0 ||
      (coverage & HORIZONTAL) === 0 ||
      (coverage & (MINIMUM | CROSS_STREAM)) !== 0
    )
      return;
    const count: number = fitTrueTypeRecords({
      source: subtable,
      at: 14,
      size: 6,
      count: readTrueTypeUint16(subtable, 6, "format 0 header"),
      what: "kerning pair",
      findings,
    });
    for (let pair: number = 0; pair < count; ++pair) {
      const at: number = 14 + pair * 6;
      const key: number =
        readTrueTypeUint16(subtable, at, "pair") * 65536 +
        readTrueTypeUint16(subtable, at + 2, "pair");
      const value: number = readTrueTypeInt16(subtable, at + 4, "pair");
      pairs.set(
        key,
        (coverage & OVERRIDE) !== 0 ? value : (pairs.get(key) ?? 0) + value,
      );
    }
  }
}
