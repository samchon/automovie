import type { IAutoMovieFont } from "@automovie/interface";

import { takePart } from "../fault/takePart";
import type { ITrueTypeBytes } from "./ITrueTypeBytes";
import { fitTrueTypeRecords } from "./fitTrueTypeRecords";
import { readTrueTypeGroups } from "./readTrueTypeGroups";
import { readTrueTypeSegments } from "./readTrueTypeSegments";
import { readTrueTypeUint16 } from "./readTrueTypeUint16";
import { readTrueTypeUint32 } from "./readTrueTypeUint32";

/**
 * Reads Unicode `cmap` entries in code-point order (ISO/IEC 14496-22 §5.2.1).
 *
 * Takes the first readable subtable, one of format 12 before one of format 4. Omits glyph
 * zero and U+FFFF, and tells entries that lead to no glyph. Throws where no subtable of a
 * supported format can be read, since no character then has a glyph.
 */
export function readTrueTypeCharacterMap(
  reader: ITrueTypeBytes,
  glyphCount: number,
  findings: IAutoMovieFont.IFinding[],
): Map<number, number> {
  const count: number = fitTrueTypeRecords({
    source: reader,
    at: 4,
    size: 8,
    count: readTrueTypeUint16(reader, 2, "header"),
    what: "encoding record",
    findings,
  });
  // Several records often share one subtable.
  const groups: Set<number> = new Set();
  const segments: Set<number> = new Set();
  for (let index: number = 0; index < count; ++index) {
    const record: number = 4 + index * 8;
    const platform: number = readTrueTypeUint16(reader, record, "record");
    const encoding: number = readTrueTypeUint16(reader, record + 2, "record");
    const unicode: boolean =
      platform === 0 || (platform === 3 && (encoding === 1 || encoding === 10));
    if (!unicode) continue;
    const at: number = readTrueTypeUint32(reader, record + 4, "record");
    const format: number | null = takePart(
      findings,
      (): number => readTrueTypeUint16(reader, at, "subtable"),
      null,
      SKIPPED,
    );
    if (format === 12) groups.add(at);
    else if (format === 4) segments.add(at);
  }

  for (const [subtables, read] of [
    [groups, readTrueTypeGroups],
    [segments, readTrueTypeSegments],
  ] as const)
    for (const at of subtables) {
      const map: Map<number, number> | null = takePart(
        findings,
        (): Map<number, number> => read({ reader, at, glyphCount, findings }),
        null,
        SKIPPED,
      );
      if (map !== null) {
        let ordered: boolean = true;
        let previous: number = -1;
        for (const codePoint of map.keys()) {
          if (codePoint < previous) {
            ordered = false;
            break;
          }
          previous = codePoint;
        }
        return ordered
          ? map
          : new Map(
              [...map.entries()].sort(
                (a: [number, number], b: [number, number]): number =>
                  a[0] - b[0],
              ),
            );
      }
    }
  throw new Error(
    "TrueType cmap has no readable Unicode subtable of format 4 or 12 (platform 0, or platform 3 encoding 1 or 10)",
  );
}

/** What happens to a subtable that cannot be read. */
const SKIPPED: string = "The subtable was left out.";
