import type { ITrueTypeBytes } from "./ITrueTypeBytes";
import type { ITrueTypeOptions } from "./ITrueTypeOptions";
import { readTrueTypeClasses } from "./readTrueTypeClasses";
import { readTrueTypeCoverage } from "./readTrueTypeCoverage";
import { readTrueTypeInt16 } from "./readTrueTypeInt16";
import { readTrueTypeTag } from "./readTrueTypeTag";
import { readTrueTypeUint16 } from "./readTrueTypeUint16";
import { readTrueTypeUint32 } from "./readTrueTypeUint32";

/**
 * Reads the kerning of a `GPOS` table for the given glyphs, by `left * 65536 + right` in
 * font units.
 *
 * Lookups of one script add. Within a lookup the first subtable that holds a pair decides
 * it, and one with classes decides every pair of a covered left glyph. Without a script
 * from the caller all scripts are read, the default one first, and the first that adjusts
 * a pair decides it. Only the advance of the left glyph is taken, since the contract of a
 * font states no other adjustment.
 *
 * @reference OpenType specification, "GPOS", Lookup type 2 subtable: pair adjustment
 * positioning, https://learn.microsoft.com/typography/opentype/spec/gpos
 * @returns The pairs, or null if the font states no kerning here.
 */
export function readTrueTypePairAdjustments(
  reader: ITrueTypeBytes,
  glyphs: ReadonlySet<number>,
  options: Pick<ITrueTypeOptions, "script" | "language"> = {},
): Map<number, number> | null {
  const scripts: number = word(4);
  const features: number = word(6);
  const lookups: number = word(8);
  const systems: ReadonlyMap<string, readonly number[]> = selectLookups();
  if (systems.size === 0) return null;
  const pairs: Map<number, number> = new Map();
  for (const list of systems.values()) {
    const own: Map<number, number> = new Map();
    for (const index of list) addLookup(index, own);
    for (const [key, value] of own) if (!pairs.has(key)) pairs.set(key, value);
  }
  return pairs;

  function word(offset: number): number {
    return readTrueTypeUint16(reader, offset, "GPOS table");
  }

  /** Tagged offsets of a list, relative to its base. */
  function records(at: number, base: number): { tag: string; at: number }[] {
    return Array.from(
      { length: word(at) },
      (_: unknown, index: number): { tag: string; at: number } => {
        const record: number = at + 2 + index * 6;
        return {
          tag: readTrueTypeTag(reader, record, "GPOS table"),
          at: base + word(record + 4),
        };
      },
    );
  }

  /** Kerning lookups of each selected script, once for each distinct list. */
  function selectLookups(): Map<string, number[]> {
    const all: { tag: string; at: number }[] = records(scripts, scripts);
    const chosen: { tag: string; at: number }[] =
      options.script !== undefined
        ? all.filter(({ tag }): boolean => tag === options.script)
        : [
            ...all.filter(({ tag }): boolean => tag === "DFLT"),
            ...all.filter(({ tag }): boolean => tag !== "DFLT"),
          ];
    const entries: { tag: string; at: number }[] = records(features, features);
    const result: Map<string, number[]> = new Map();
    for (const script of chosen) {
      const named: { tag: string; at: number } | undefined = records(
        script.at + 2,
        script.at,
      ).find(({ tag }): boolean => tag === options.language);
      const standard: number = word(script.at);
      const system: number | null =
        named?.at ?? (standard === 0 ? null : script.at + standard);
      if (system === null) continue;
      const indices: number[] = Array.from(
        { length: word(system + 4) },
        (_: unknown, index: number): number => word(system + 6 + index * 2),
      );
      const required: number = word(system + 2);
      const list: Set<number> = new Set();
      for (const index of [required, ...indices]) {
        const feature: { tag: string; at: number } | undefined = entries[index];
        if (feature?.tag !== "kern") continue;
        const count: number = word(feature.at + 2);
        for (let k: number = 0; k < count; ++k)
          list.add(word(feature.at + 4 + k * 2));
      }
      if (list.size === 0) continue;
      const ordered: number[] = [...list].sort(
        (a: number, b: number): number => a - b,
      );
      result.set(ordered.join(), ordered);
    }
    return result;
  }

  function addLookup(index: number, own: Map<number, number>): void {
    const lookup: number = lookups + word(lookups + 2 + index * 2);
    const decided: Set<number> = new Set();
    const closed: Set<number> = new Set();
    const count: number = word(lookup + 4);
    for (let k: number = 0; k < count; ++k) {
      let type: number = word(lookup);
      let at: number = lookup + word(lookup + 6 + k * 2);
      if (type === 9) {
        type = word(at + 2);
        at += readTrueTypeUint32(reader, at + 4, "GPOS table");
      }
      if (type === 2) addSubtable(at);
    }

    function addSubtable(at: number): void {
      const format: number = word(at);
      const coverage: Map<number, number> = readTrueTypeCoverage(
        reader,
        at + word(at + 2),
      );
      const first: number = word(at + 4);
      const second: number = word(at + 6);
      const size: number = 2 * (bits(first) + bits(second));
      // Fields of a value stand in the order of their bits, two bytes each.
      const field: number | null =
        (first & X_ADVANCE) === 0 ? null : 2 * bits(first & (X_ADVANCE - 1));
      if (format === 1)
        for (const [left, slot] of coverage) {
          if (!glyphs.has(left) || closed.has(left)) continue;
          const set: number = at + word(at + 10 + slot * 2);
          const length: number = word(set);
          for (let k: number = 0; k < length; ++k) {
            const record: number = set + 2 + k * (2 + size);
            adjust(left, word(record), advance(record + 2, field));
          }
        }
      else if (format === 2) {
        const classes: Map<number, number> = readTrueTypeClasses(
          reader,
          at + word(at + 8),
        );
        const rights: Map<number, number> = readTrueTypeClasses(
          reader,
          at + word(at + 10),
        );
        const rows: number = word(at + 12);
        const columns: number = word(at + 14);
        const members: Map<number, number[]> = new Map();
        for (const glyph of glyphs) {
          const own: number = rights.get(glyph) ?? 0;
          const list: number[] | undefined = members.get(own);
          if (list === undefined) members.set(own, [glyph]);
          else list.push(glyph);
        }
        for (const left of coverage.keys()) {
          if (!glyphs.has(left) || closed.has(left)) continue;
          const row: number = classes.get(left) ?? 0;
          if (row >= rows) continue;
          for (const [column, list] of members) {
            if (column >= columns) continue;
            const value: number = advance(
              at + 16 + (row * columns + column) * size,
              field,
            );
            if (value !== 0)
              for (const right of list) adjust(left, right, value);
          }
          closed.add(left);
        }
      }
    }

    function adjust(left: number, right: number, value: number): void {
      const key: number = left * 65536 + right;
      if (!glyphs.has(right) || decided.has(key)) return;
      decided.add(key);
      own.set(key, (own.get(key) ?? 0) + value);
    }
  }

  function advance(at: number, field: number | null): number {
    return field === null
      ? 0
      : readTrueTypeInt16(reader, at + field, "GPOS value");
  }
}

/** Bit of the horizontal advance in the format of a value record. */
const X_ADVANCE: number = 0x0004;

/** Number of set bits. */
function bits(value: number): number {
  let count: number = 0;
  for (let rest: number = value; rest !== 0; rest &= rest - 1) ++count;
  return count;
}
