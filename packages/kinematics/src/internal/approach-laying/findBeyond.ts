import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieWorkObserver } from "@automovie/interface";

import type { IFurthest } from "./IFurthest";
import type { ILaidTrack } from "./ILaidTrack";
import type { ITrack } from "./ITrack";

/**
 * Read how far a track goes past its targets and its begin, up to the last target, from
 * the extremes of its cubics.
 *
 * Several numbers that move together are read along the way that leads to the target.
 *
 * @param work Charged the cubics of the curve before they are read.
 */
export function findBeyond(
  track: ITrack,
  { curve }: ILaidTrack,
  work?: IAutoMovieWorkObserver,
): readonly IFurthest[] {
  if (!curve) return [];
  work?.debit("operations", track.targets.length + curve.coefficients.length / 4);
  const anchors = [
    { second: track.start, value: track.value },
    ...track.targets,
  ];
  const found: (IFurthest | undefined)[] = anchors.map(() => undefined);
  const { times, coefficients, width } = curve;
  const cubic: Float64Array = new Float64Array(4);
  let piece: number = 0;
  for (let gap: number = 1; gap < anchors.length; ++gap) {
    const [from, to] = [anchors[gap - 1]!, anchors[gap]!];
    const way: Float64Array = to.value.map(
      (value, c) => value - from.value[c]!,
    );
    const length: number = Math.sqrt(
      way.reduce((sum, value) => sum + value * value, 0),
    );
    // Without a way the one before it tells the direction.
    if (length === 0 && width > 1) continue;
    const unit: Float64Array = length === 0
      ? Float64Array.of(1)
      : way.map((value) => value / length);
    while (times[piece + 1]! <= from.second) ++piece;
    for (; piece < times.length - 1 && times[piece]! < to.second; ++piece) {
      cubic.fill(0);
      for (let c: number = 0; c < width; ++c) {
        const at: number = 4 * (width * piece + c);
        cubic[0] = cubic[0]! + unit[c]! * (coefficients[at]! - from.value[c]!);
        for (let order: number = 1; order < 4; ++order)
          cubic[order] = cubic[order]! + unit[c]! * coefficients[at +
          order]!;
      }
      const begin: number = times[piece]!;
      const range = AutoMovieGeometryCubicPieceOperations.cubicRange(
        cubic,
        0,
        Math.max(0, from.second - begin),
        Math.min(times[piece + 1]!, to.second) - begin,
      );
      for (const [target, amount, second] of [
        [gap - 1, -range.least, begin + range.leastAt],
        [gap, range.greatest - length, begin + range.greatestAt],
      ] as const)
        if (amount > track.tolerance && amount > (found[target]?.amount ??
          0))
          found[target] = { target: target - 1, second, amount };
      if (times[piece + 1]! > to.second) break;
    }
  }
  return found.filter((one) => one !== undefined);
}
