import {
  AutoMovieGeometryMath,
  type AutoMovieGeometryRigRoomOperations,
} from "@automovie/geometry";
import type { IAutoMovieRigRange } from "@automovie/interface";

import type { INumberRates } from "../least-work/INumberRates";
import { multiplyVariation } from "../least-work/multiplyVariation";
import { rootVariation } from "../least-work/rootVariation";
import { slopeVariation } from "../least-work/slopeVariation";

/**
 * Bound the size of a swing without a measured border and its first to fourth rate over a part.
 *
 * The size is the length of both numbers, each as a share of its range on the side where it is. A number
 * that changes its side has a corner there, and so has the size in the middle. Beside a corner only the
 * first rate has a bound.
 *
 * @param seconds Length of the part.
 * @returns The bounds with the least size over the part, 0 or less where the swing can reach the middle.
 */
export function swingVariation(
  bounds: AutoMovieGeometryRigRoomOperations.ISwingBounds,
  x: INumberRates,
  y: INumberRates,
  seconds: number,
): { readonly rates: Float64Array; readonly least: number } {
  const { hypot } = AutoMovieGeometryMath;
  const [first, second]: readonly Float64Array[] = [shareOf(bounds.x, x), shareOf(bounds.y, y)];
  const both: Float64Array = first!.map((rate: number, order: number): number => hypot(rate, second![order]!));
  const begin: number = hypot(
    x.begin * slopeAt(bounds.x, x.begin >= 0),
    y.begin * slopeAt(bounds.y, y.begin >= 0),
  );
  const least: number = begin - both[1]! * seconds;
  if (least > 0) return { rates: rootVariation(multiplyVariation(both, both), least), least };
  return {
    rates: both[1]! > 0 ? Float64Array.of(both[0]!, both[1]!, Infinity, Infinity, Infinity) : both,
    least,
  };
}

/** Bound one number as a share of its range. */
function shareOf(range: IAutoMovieRigRange, { least, greatest, rates }: INumberRates): Float64Array {
  const slopes: readonly number[] = [
    ...(greatest > 0 ? [slopeAt(range, true)] : []),
    ...(least < 0 ? [slopeAt(range, false)] : []),
  ];
  return slopeVariation(slopes, Math.max(0, ...slopes) * rates[0]!, rates);
}

/** Share of a range for one unit on one side. A bound of 0 leaves no room there and counts none. */
function slopeAt({ least, most }: IAutoMovieRigRange, isOver: boolean): number {
  const room: number = isOver ? most : -least;
  return room > 0 ? 1 / room : 0;
}
