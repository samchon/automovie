import type { ILevelGroup } from "./ILevelGroup";
import type { IMassSpan } from "./IMassSpan";
import { listCurveKnots } from "./listCurveKnots";

/** Rounding of a second that comes from a few sums. */
const ROUNDING: number = 64 * Number.EPSILON;

/**
 * Cut the phases of a group at every wish and at every knot of a curve that acts in them.
 *
 * Two cuts that differ by the rounding of their seconds are one.
 *
 * @param pieces Least number of equal parts of a phase, by its index. Each part between
 *   two cuts gets its share of them, rounded up.
 */
export function cutMassSpans(
  { phases, wishes, base }: Pick<ILevelGroup, "phases" | "wishes" | "base">,
  pieces: (phase: number) => number,
): IMassSpan[] {
  const common: readonly number[] = [
    ...wishes.map(({ second }) => second),
    ...(base ? listCurveKnots(base) : []),
  ];
  return phases.flatMap((
    { source: { interval, applied, inner }, contacts, holds },
    phase,
  ) => {
    const { start, end } = interval;
    const near: number = ROUNDING * Math.max(1, Math.abs(start), Math.abs(end));
    const curves = [
      inner, ...contacts.flatMap(({ moves, turns, load, slid, passed }) => [moves, turns, load, ...slid.map((
        { against },
      ) => against), passed && passed.along, passed && passed.least, passed && passed.most]), ...holds.map((
        { at },
      ) => at),
      ...applied.flatMap(({ force, moment, at }) => [force, moment, at ?? null]),
    ];
    const cuts: number[] = [start];
    for (
      const second of
      [...common, ...curves.flatMap((curve) => (curve ? listCurveKnots(curve) : []))].sort((
      a,
      b,
    ) => a - b)
    )
      if (second > cuts[cuts.length - 1]! + near && second < end - near)
        cuts.push(second);
    const share: number = pieces(phase) / (end - start);
    return cuts.flatMap((begin, index) => {
      const length: number = (cuts[index + 1] ?? end) - begin;
      const count: number = Math.max(1, Math.ceil(share * length - near));
      return Array.from({ length: count }, (_, part): IMassSpan => ({
        phase, begin: begin + (part * length) / count, end: part === count - 1 ? begin + length : begin + ((part + 1) * length) / count, height: [],
      }));
    });
  });
}
