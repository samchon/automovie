import type { IHeldCut } from "./IHeldCut";
import type { ILevelGroup } from "./ILevelGroup";
import type { IMassSpan } from "./IMassSpan";
import { shiftPolynomial } from "./shiftPolynomial";

/** Rounding of a second that comes from a few sums. */
const ROUNDING: number = 64 * Number.EPSILON;

/**
 * Cut the time of all groups into cells, so that a force between two of them has the same
 * cells on both.
 *
 * Each cell lies in one span of the height of each group. Where something bears, it is no
 * longer than `longest` and than half its phase.
 *
 * @param heights Spans of each group with their height, those of the rest behind the end too.
 * @param rests Whether each group is asked to come to rest behind its end.
 * @param longest Seconds.
 * @param finer Number of parts into which each cell where something bears is cut further.
 * @returns The cells of each group in order.
 */
export function cutHeldCells(
  groups: readonly Pick<ILevelGroup, "phases">[],
  heights: readonly (readonly IMassSpan[])[],
  rests: readonly boolean[],
  longest: number,
  finer: number,
): readonly (readonly IHeldCut[])[] {
  const ends: readonly number[] = groups.map(
    ({ phases }) => phases[phases.length - 1]!.source.interval.end,
  );
  const near: number = ROUNDING *
    Math.max(1, ...ends.map(Math.abs), ...groups.map((
    { phases },
  ) => Math.abs(phases[0]!.source.interval.start)));
  const lies = ({ begin, end }: IMassSpan): number => (begin + end) / 2;
  const kept: readonly (readonly IMassSpan[])[] = heights.map((spans, group) =>
    spans.filter((span) => rests[group] || lies(span) < ends[group]!),
  );

  const seconds: number[] = [];
  for (
    const second of
    kept.flatMap((spans) => spans.flatMap(({ begin, end }) => [begin, end])).sort((
    a,
    b,
  ) => a - b)
  )
    if (!seconds.length || second > seconds[seconds.length -
      1]! + near)
      seconds.push(second);

  const cuts: IHeldCut[][] = groups.map(() => []);
  let cell: number = 0;
  for (const [index, end] of seconds.slice(1).entries()) {
    const begin: number = seconds[index]!;
    const middle: number = (begin + end) / 2;
    const own: readonly (IMassSpan | undefined)[] = kept.map((spans) =>
      spans.find((span) => span.begin < middle && span.end > middle),
    );
    let least: number = 0;
    for (const [group, span] of own.entries()) {
      const phase = span && groups[group]!.phases[span.phase]!;
      if (phase?.bears)
        least =
          Math.max(least, 1 / longest, 2 / (phase.source.interval.end - phase.source.interval.start));
    }
    const count: number = least > 0
      ? finer * Math.max(1, Math.ceil(least * (end - begin) - PARTS))
      : 1;
    for (let part: number = 0; part < count; ++part, ++cell) {
      const from: number = begin + ((end - begin) * part) / count;
      const to: number = part === count - 1
        ? end
        : begin + ((end - begin) * (part + 1)) / count;
      for (const [group, span] of own.entries())
        if (span)
          cuts[group]!.push({ phase: span.phase, begin: from, end: to, height: shiftPolynomial(span.height, from - span.begin), cell, rest: middle > ends[group]! });
    }
  }
  return cuts;
}

/** Rounding of a number of parts. */
const PARTS: number = 1e-9;
