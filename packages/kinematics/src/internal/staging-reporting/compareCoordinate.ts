import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import { coordinateCubic } from "../motion-measuring/coordinateCubic";
import { coordinateKnots } from "../motion-measuring/coordinateKnots";
import { cubicCrossings } from "../motion-measuring/cubicCrossings";
import type { IDifference } from "./IDifference";

/**
 * Find the times in which a coordinate differs between two motions by more than a tolerance.
 *
 * Between two knots of either motion the difference is one cubic, so the ends of these times
 * and the greatest difference in each are roots, and none is searched. Times that touch are
 * one.
 *
 * @param interval Seconds in which both motions have the body.
 */
export function compareCoordinate(
  played: IAutoMovieStagedMotion,
  laid: IAutoMovieStagedMotion,
  body: number,
  coordinate: number,
  tolerance: number,
  interval: IAutoMovieMotionInterval,
): readonly IDifference[] {
  const { cubicRange } = AutoMovieGeometryCubicPieceOperations;
  const [own, other] = [played.bodies[body]!, laid.bodies[body]!];
  const { start, end } = interval;
  const knots: readonly number[] = [
    ...coordinateKnots(played, own, [coordinate], interval),
    ...coordinateKnots(laid, other, [coordinate], interval),
  ];
  const cuts: readonly number[] = [
    start,
    ...[...new Set(knots)].sort((a, b) => a - b),
    end,
  ];
  const found: IDifference[] = [];
  let isOpen: boolean = false;
  for (const [index, to] of cuts.slice(1).entries()) {
    const from: number = cuts[index]!;
    const below: Float64Array = coordinateCubic(laid, other, coordinate, from);
    const cubic: Float64Array = coordinateCubic(played, own, coordinate, from).map(
      (one, power) => one - below[power]!,
    );
    const passes: readonly number[] = [tolerance, -tolerance].flatMap((level) => cubicCrossings(cubic, to - from, level)).sort(
      (a, b) => a - b,
    );
    const borders: readonly number[] = [0, ...passes, to - from];
    for (const [part, until] of borders.slice(1).entries()) {
      const since: number = borders[part]!;
      const { greatest, greatestAt, least, leastAt } = cubicRange(
        cubic,
        0,
        since,
        until,
      );
      const [most, worst]: readonly [number, number] = greatest >= -least
        ? [greatest, greatestAt]
        : [least, leastAt];
      // Inside of two crossings it is above the tolerance as a whole or nowhere.
      const middle: number = AutoMovieGeometryCubicPieceOperations.cubicValue(
        cubic,
        0,
        since + (until - since) / 2,
      );
      if (!(Math.abs(middle) > tolerance)) {
        isOpen = false;
        continue;
      }
      const piece: IDifference = {
        interval: {
          start: from + since,
          end: until === to - from ? to : from + until,
        },
        most,
        worst: from + worst,
      };
      const before: IDifference | undefined = found.at(-1);
      if (!isOpen || !before) found.push(piece);
      else found[found.length - 1] = {
        ...(Math.abs(piece.most) > Math.abs(before.most) ? piece : before),
        interval: { start: before.interval.start, end: piece.interval.end },
      };
      isOpen = true;
    }
  }
  return found;
}
