import type { IAutoMovieFont } from "@automovie/interface";

import type { ITrueTypeBytes } from "./ITrueTypeBytes";
import { readTrueTypeUint16 } from "./readTrueTypeUint16";
import { readTrueTypeUint8 } from "./readTrueTypeUint8";
import { requireTrueTypeSpan } from "./requireTrueTypeSpan";

/**
 * Reads family and licence name records (ISO/IEC 14496-22 §5.2.6).
 *
 * Prefers US English Windows Unicode, other Windows Unicode, then Unicode
 * platform. The Macintosh Roman fallback accepts ASCII only. Missing records
 * are `null` and out-of-bounds records throw.
 */
export function readTrueTypeNames(
  reader: ITrueTypeBytes,
): IAutoMovieFont["names"] {
  const count: number = readTrueTypeUint16(reader, 2, "name header");
  const strings: number = readTrueTypeUint16(reader, 4, "name header");
  requireTrueTypeSpan(reader, 6, count * 12, "name records");
  const best: Map<number, IRankedName> = new Map();
  for (let index: number = 0; index < count; ++index) {
    const record: number = 6 + index * 12;
    const platform: number = readTrueTypeUint16(reader, record, "name record");
    const encoding: number = readTrueTypeUint16(
      reader,
      record + 2,
      "name record",
    );
    const language: number = readTrueTypeUint16(
      reader,
      record + 4,
      "name record",
    );
    const id: number = readTrueTypeUint16(reader, record + 6, "name record");
    if (id !== 1 && id !== 13 && id !== 14) continue;
    const length: number = readTrueTypeUint16(
      reader,
      record + 8,
      "name record",
    );
    const at: number =
      strings + readTrueTypeUint16(reader, record + 10, "name record");
    requireTrueTypeSpan(reader, at, length, "name string");

    let rank: number;
    let text: string | null = null;
    if (platform === 3 && (encoding === 1 || encoding === 10)) {
      rank = language === 0x0409 ? 0 : 1;
      text = utf16(reader, at, length);
    } else if (platform === 0) {
      rank = 2;
      text = utf16(reader, at, length);
    } else if (platform === 1 && encoding === 0) {
      rank = 3;
      const codes: number[] = [];
      for (let byte: number = 0; byte < length; ++byte)
        codes.push(readTrueTypeUint8(reader, at + byte, "name string"));
      if (codes.every((code: number): boolean => code < 0x80))
        text = String.fromCharCode(...codes);
    } else continue;
    if (text === null) continue;
    const previous: IRankedName | undefined = best.get(id);
    if (previous === undefined || rank < previous.rank)
      best.set(id, { rank, text });
  }
  return {
    family: best.get(1)?.text ?? null,
    licenseDescription: best.get(13)?.text ?? null,
    licenseUrl: best.get(14)?.text ?? null,
  };
}

/**
 * Decode UTF-16BE code units, surrogate pairs included.
 */
function utf16(reader: ITrueTypeBytes, at: number, length: number): string {
  const units: number[] = [];
  for (let unit: number = 0; unit + 1 < length; unit += 2)
    units.push(readTrueTypeUint16(reader, at + unit, "name string"));
  return String.fromCharCode(...units);
}

/**
 * The best name read so far for one name ID, ranked by platform preference.
 */
interface IRankedName {
  rank: number;
  text: string;
}
