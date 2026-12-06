import type { ITrueTypeBytes } from "./ITrueTypeBytes";
import { readTrueTypeInt16 } from "./readTrueTypeInt16";
import { readTrueTypeUint16 } from "./readTrueTypeUint16";
import { requireTrueTypeSpan } from "./requireTrueTypeSpan";
import { sliceTrueTypeBytes } from "./sliceTrueTypeBytes";

/**
 * Reads horizontal `kern` format 0 values (ISO/IEC 14496-22 §5.7.4).
 *
 * Pairs use `left * 65536 + right` keys and font units. Values add until a
 * subtable overrides them. Apple version 1.0 contributes no pairs.
 * Out-of-bounds fields throw.
 */
export function readTrueTypeKerning(
  reader: ITrueTypeBytes,
): Map<number, number> {
  // The Apple-format table (a 32-bit version 1.0) is not the OpenType one and
  // contributes no pairs, like a font without kerning.
  if (readTrueTypeUint16(reader, 0, "kern header") !== 0) return new Map();
  const tables: number = readTrueTypeUint16(reader, 2, "kern header");
  const pairs: Map<number, number> = new Map();
  let cursor: number = 4;
  for (let table: number = 0; table < tables; ++table) {
    const length: number = readTrueTypeUint16(
      reader,
      cursor + 2,
      "kern subtable header",
    );
    const subtable: ITrueTypeBytes = sliceTrueTypeBytes(
      reader,
      cursor,
      length,
      "kern subtable",
    );
    const coverage: number = readTrueTypeUint16(
      subtable,
      4,
      "kern subtable header",
    );
    if (
      coverage >> 8 === 0 &&
      (coverage & HORIZONTAL) !== 0 &&
      (coverage & (MINIMUM | CROSS_STREAM)) === 0
    ) {
      const count: number = readTrueTypeUint16(
        subtable,
        6,
        "kern format 0 header",
      );
      requireTrueTypeSpan(subtable, 14, count * 6, "kern format 0 pairs");
      for (let pair: number = 0; pair < count; ++pair) {
        const at: number = 14 + pair * 6;
        const key: number =
          readTrueTypeUint16(subtable, at, "kern pair") * 65536 +
          readTrueTypeUint16(subtable, at + 2, "kern pair");
        const value: number = readTrueTypeInt16(subtable, at + 4, "kern pair");
        pairs.set(
          key,
          (coverage & OVERRIDE) !== 0 ? value : (pairs.get(key) ?? 0) + value,
        );
      }
    }
    cursor += length;
  }
  return pairs;
}

/**
 * `kern` subtable coverage bit 0 (ISO/IEC 14496-22, section 5.7.4): set when
 * the subtable holds horizontal data, clear for vertical.
 */
const HORIZONTAL: number = 0x01;

/**
 * Coverage bit 1: set when the subtable holds minimum values, not kerning.
 */
const MINIMUM: number = 0x02;

/**
 * Coverage bit 2: set when the kerning is perpendicular to the text flow.
 */
const CROSS_STREAM: number = 0x04;

/**
 * Coverage bit 3: set when the subtable's value replaces the value accumulated
 * so far rather than adding to it.
 */
const OVERRIDE: number = 0x08;
