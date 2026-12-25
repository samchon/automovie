import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { rootsBetween } from "../path-laying/rootsBetween";

/**
 * Let a progress rest at an end of its way for as long as it would lie beyond it.
 *
 * @param rounding What lies beyond by no more than this is on the way.
 */
export function holdProgress(
  progress: IAutoMovieStagedCurve,
  first: number,
  last: number,
  rounding: number,
): IHeldProgress {
  const { cubicRange, cubicValue, restartCubicPiece } = AutoMovieGeometryCubicPieceOperations;
  const { times, coefficients } = progress;
  const knots: number[] = [times[0]!];
  const cubics: number[] = [];
  let beyond: number | null = null;
  let second: number = times[0]!;
  const excess = (value: number): number => Math.max(
    first - value,
    value - last,
  );
  const append = (to: number, cubic: readonly number[]): void => {
    knots.push(to);
    cubics.push(...cubic);
  };
  for (let piece: number = 0; piece < times.length - 1; ++piece) {
    const [from, to]: readonly [number, number] = [
      times[piece]!,
      times[piece + 1]!,
    ];
    const own: readonly number[] = Array.from(
      coefficients.subarray(4 * piece, 4 * piece + 4),
    );
    const { least, greatest } = cubicRange(
      coefficients,
      4 * piece,
      0,
      to - from,
    );
    if (Math.max(excess(least), excess(greatest)) <= rounding) {
      append(to, own);
      continue;
    }
    // The progress may miss an end by the rounding, and so may the second at which it is there.
    const speed = cubicRange(coefficients, 4 * piece, 0, to - from, 1);
    const near: number = rounding / Math.max(1, -speed.least, speed.greatest);
    const cuts: readonly number[] = [
      0,
      ...[first, last].flatMap((end) => rootsBetween([own[0]! - end, own[1]!, own[2]!, own[3]!], 0, to - from, near)).sort((
        a,
        b,
      ) => a - b),
      to - from,
    ];
    for (let cut: number = 1; cut < cuts.length; ++cut) {
      const [low, high]: readonly [number, number] = [
        cuts[cut - 1]!,
        cuts[cut]!,
      ];
      if (high <= low) continue;
      const middle: number = cubicValue(
        coefficients,
        4 * piece,
        (low + high) / 2,
      );
      const until: number = cut === cuts.length - 1 ? to : from + high;
      if (excess(middle) <= 0) {
        const part: Float64Array = new Float64Array(4);
        restartCubicPiece(part, 0, coefficients, 4 * piece, low);
        append(until, [...part]);
        continue;
      }
      if (beyond === null) second = from + low;
      const range = cubicRange(coefficients, 4 * piece, low, high);
      const far: number = excess(range.least) > excess(range.greatest)
        ? range.least
        : range.greatest;
      if (beyond === null || excess(far) > excess(beyond)) beyond = far;
      append(until, [middle < first ? first : last, 0, 0, 0]);
    }
  }
  return {
    curve: beyond === null
      ? progress
      : {
          ...progress,
          times: Float64Array.from(knots),
          coefficients: Float64Array.from(cubics),
        },
    beyond,
    second,
  };
}

/** A progress that stays on its way. */
interface IHeldProgress {
  readonly curve: IAutoMovieStagedCurve;

  /** The place farthest beyond the way that was asked for, or `null`. */
  readonly beyond: number | null;

  /** The second at which it would first leave the way. */
  readonly second: number;
}
