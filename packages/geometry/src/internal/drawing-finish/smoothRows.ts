import type { IAutoMovieVector2 } from "@automovie/interface";

import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import { interpolateMonotone } from "../monotone-cubic/interpolateMonotone";
import type { ISectionLoop } from "./ISectionLoop";

/** Add the rows between stations that keep the sides within the drawn deviation of the curves through them. */
export function smoothRows(
  rows: readonly ISectionLoop.IRow[],
): readonly ISectionLoop.IRow[] {
  const knots: number[] = rows.map(({ at }) => at);
  const lines = rows[0]!.ring.map((_, j) => ({
    x: interpolateMonotone({
      knots,
      values: rows.map(({ ring }) => ring[j]!.x),
    }),
    y: interpolateMonotone({
      knots,
      values: rows.map(({ ring }) => ring[j]!.y),
    }),
  }));
  const read = (at: number): IAutoMovieVector2[] => lines.map(({ x, y }) => ({
    x: x(at),
    y: y(at),
  }));
  return rows.flatMap((row, k): ISectionLoop.IRow[] => {
    const next = rows[k + 1];
    if (!next) return [row];
    const divide = (parts: number): ISectionLoop.IRow[] =>
      Array.from({ length: parts }, (_, i) => {
        if (i === 0) return row;
        const at: number = row.at + (next.at - row.at) * (i / parts);
        return { at, ring: read(at) };
      });
    let drawn: ISectionLoop.IRow[] = divide(1);
    while (drawn.length < MOST && misses([...drawn, next]))
      drawn = divide(2 * drawn.length);
    return drawn;
  });

  /** A cubic can cross its chord in the middle, so each quarter is read too. */
  function misses(parts: readonly ISectionLoop.IRow[]): boolean {
    return parts.some(({ at, ring }, i) => {
      const next = parts[i + 1];
      return next !== undefined && [0.25, 0.5, 0.75].some((share) =>
        read(at + (next.at - at) * share).some(({ x, y }, j) => {
          const [from, to] = [ring[j]!, next.ring[j]!];
          const wide: number = x - (from.x + (to.x - from.x) * share);
          const high: number = y - (from.y + (to.y - from.y) * share);
          return wide * wide + high * high > DRAWN_DEVIATION * DRAWN_DEVIATION;
        }));
    });
  }
}

/** Most parts of the way from one station to the next. */
const MOST: number = 32;
