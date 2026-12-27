import type { IXmlElement } from "./IXmlElement";
import { finiteNumber } from "./finiteNumber";
import { leastCommonMultiple } from "./leastCommonMultiple";
import { xmlChildren } from "./xmlChildren";

/**
 * Read a `time` as one fraction with its written groups.
 *
 * A plus sign in `beats` and several pairs of `beats` and `beat-type` both
 * write groups: 3+2/8, or 2/4 + 3/8, which counts in the shorter note.
 *
 * @reference W3C MusicXML 4.0, elements `time`, `beats` and `beat-type`
 * @returns Null for a `time` without a whole fraction, such as
 *   `senza-misura`.
 */
export function readMusicXmlTime(
  time: IXmlElement,
): { numerator: number; denominator: number; groups: number[] | null } | null {
  const beats: IXmlElement[] = xmlChildren(time, "beats");
  const types: number[] = xmlChildren(time, "beat-type").map(
    ({ text }: IXmlElement): number => countOf(text),
  );
  const counts: number[][] = beats.map(({ text }: IXmlElement): number[] =>
    text.split("+").map(countOf),
  );
  const whole: boolean =
    counts.length !== 0 &&
    counts.length === types.length &&
    [...types, ...counts.flat()].every(
      (value: number): boolean => Number.isInteger(value) && value >= 1,
    );
  if (!whole) return null;
  const denominator: number = types.reduce(leastCommonMultiple, 1);
  const groups: number[] = counts.flatMap(
    (group: number[], index: number): number[] =>
      group.map(
        (count: number): number => (count * denominator) / types[index]!,
      ),
  );
  return {
    numerator: groups.reduce(
      (sum: number, count: number): number => sum + count,
      0,
    ),
    denominator,
    groups: groups.length > 1 ? groups : null,
  };
}

/** The number that a text writes. Zero, which no time has, stands for any other text. */
function countOf(text: string): number {
  return finiteNumber(text) ?? 0;
}
