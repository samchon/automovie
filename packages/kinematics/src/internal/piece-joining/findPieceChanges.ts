import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { findCurveChange } from "../curve-writing/findCurveChange";
import type { IPieceChange } from "./IPieceChange";

/**
 * Tell when each body moves otherwise in one movement than in another.
 *
 * It compares the numbers of the curves and what the root of a body is stated
 * in. A body that hangs on a changed one is not named, because its own curves
 * may still be the same.
 *
 * @returns The changes by the number of the body. One without any is not in it.
 */
export function findPieceChanges(
  before: readonly IAutoMovieResolvedPieces[],
  after: readonly IAutoMovieResolvedPieces[],
): Map<number, IPieceChange[]> {
  const changes: Map<number, IPieceChange[]> = new Map();
  for (const body of new Set([...before, ...after].map((one) => one.body))) {
    const own: readonly IPieceChange[] = compare(
      before.filter((one) => one.body === body),
      after.filter((one) => one.body === body),
    );
    if (own.length > 0) changes.set(body, [...own]);
  }
  return changes;
}

function compare(
  before: readonly IAutoMovieResolvedPieces[],
  after: readonly IAutoMovieResolvedPieces[],
): readonly IPieceChange[] {
  const isAlike: boolean =
    before.length === after.length &&
    before.every(({ holder, interval }, index) => {
      const other: IAutoMovieResolvedPieces = after[index]!;
      return (
        holder === other.holder &&
        interval.start === other.interval.start &&
        interval.end === other.interval.end
      );
    });
  if (!isAlike)
    return [...before, ...after].map(({ interval }) => ({
      interval,
      root: true,
    }));
  return before.flatMap((one, index): readonly IPieceChange[] => {
    const other: IAutoMovieResolvedPieces = after[index]!;
    if (one === other) return [];
    const { interval } = one;
    const find = (
      a: IAutoMovieStagedCurve | null,
      b: IAutoMovieStagedCurve | null,
      root: boolean,
    ): readonly IPieceChange[] => {
      const found: IAutoMovieMotionInterval | null = findCurveChange(
        a,
        b,
        interval,
      );
      return found === null ? [] : [{ interval: found, root }];
    };
    const [off, then] = [one.parted ?? [], other.parted ?? []];
    return [
      ...find(one.place, other.place, true),
      ...find(one.attitude, other.attitude, true),
      // A link that came off moves what hangs on it and not the root.
      ...[...new Set([...off, ...then].map(({ link }) => link))].flatMap((link) => {
        const [a, b] = [off, then].map((list) => list.find((part) => part.link === link));
        return (["place", "attitude"] as const).flatMap((kind) =>
          find(a?.[kind] ?? null, b?.[kind] ?? null, false));
      }),
      ...one.coordinates.flatMap((curve, coordinate) => {
        const next: IAutoMovieStagedCurve | null =
          other.coordinates[coordinate]!;
        // Without a curve the value itself is the movement.
        if (curve === null && next === null)
          return one.still[coordinate] === other.still[coordinate]
            ? []
            : [{ interval, root: false }];
        return find(curve, next, false);
      }),
    ];
  });
}
