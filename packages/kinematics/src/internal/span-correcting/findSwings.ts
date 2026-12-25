import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { ISwing } from "./ISwing";

/**
 * Tell how far a correction swings out while it grows from nothing or fades to it.
 *
 * It has to arrive with the rate of its pose. A cubic from nothing with such a rate can go to the
 * other side first, or past the pose and back. No statement is broken there, so no check sees it.
 * What leaves the way does it along that rate alone, so the curve is read in this one direction,
 * where its extremes have a closed form.
 *
 * @param grows Whether the first piece begins with nothing.
 * @param fades Whether the last piece ends with nothing.
 */
export function findSwings(
  { body, place, attitude, coordinates }: Pick<IAutoMovieResolvedPieces, "body" | "place" | "attitude" | "coordinates">,
  grows: boolean,
  fades: boolean,
): readonly ISwing[] {
  const curves: readonly (readonly [ISwing["freedom"], IAutoMovieStagedCurve | null])[] = [
    ["place", place],
    ["attitude", attitude],
    ...coordinates.map((curve, coordinate) => [coordinate, curve] as const),
  ];
  return curves.flatMap(([freedom, curve]): readonly ISwing[] => {
    if (curve === null) return [];
    const last: number = curve.times.length - 2;
    const ends: readonly (readonly [piece: number, isFirst: boolean])[] = [
      ...(grows ? [[0, true] as const] : []),
      ...(fades ? [[last, false] as const] : []),
    ];
    return ends.flatMap(([piece, isFirst]): readonly ISwing[] => {
      const [start, end]: readonly [number, number] = [
        curve.times[piece]!,
        curve.times[piece + 1]!,
      ];
      const at: number = isFirst ? end - start : 0;
      const along: Float64Array | null = alongRate(curve, piece, at);
      if (along === null) return [];
      const to: number = AutoMovieGeometryCubicPieceOperations.cubicValue(
        along,
        0,
        at,
      );
      const range: AutoMovieGeometryCubicPieceOperations.ICubicRange = AutoMovieGeometryCubicPieceOperations.cubicRange(
        along,
        0,
        0,
        end - start,
      );
      const [over, under]: readonly [number, number] = [
        range.greatest - Math.max(0, to),
        Math.min(0, to) - range.least,
      ];
      const amount: number = Math.max(over, under);
      if (amount <= 0) return [];
      const second: number = start + (over >= under ? range.greatestAt : range.leastAt);
      return [{ body, freedom, amount, second, knot: isFirst ? end : start }];
    });
  });
}

/** One piece read along the rate that it has at `at`, or `null` where it rests there. */
function alongRate(
  { width, coefficients }: IAutoMovieStagedCurve,
  piece: number,
  at: number,
): Float64Array | null {
  const offsets: readonly number[] = Array.from(
    { length: width },
    (_, component) => 4 * (width * piece + component),
  );
  const rates: readonly number[] = offsets.map((offset) =>
    AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, offset, at),
  );
  const speed: number = Math.sqrt(
    rates.reduce((sum, rate) => sum + rate * rate, 0),
  );
  if (speed === 0) return null;
  return Float64Array.from({ length: 4 }, (_, power) =>
    offsets.reduce(
      (sum, offset, component) => sum + (rates[component]! / speed) * coefficients[offset + power]!,
      0,
    ),
  );
}
