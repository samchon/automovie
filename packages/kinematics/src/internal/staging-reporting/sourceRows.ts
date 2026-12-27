import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type { IAutoMovieMotionInterval } from "@automovie/interface";

import { cubicLevels } from "../least-work/cubicLevels";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IMeasureSource } from "../motion-measuring/IMeasureSource";
import { rowPlane } from "./rowPlane";
import { sourceFollower } from "./sourceFollower";

/** A coordinate less one column of a table over another coordinate. */
export function sourceRows(
  context: IMeasureContext,
  number: number,
  follower: number,
  leader: number,
  rows: Float64Array,
  width: number,
  column: number,
  interval: IAutoMovieMotionInterval,
): IMeasureSource {
  // Compare local displacements throughout. A large offset followed by a
  // tiny movement would otherwise round to the same row for most of a piece.
  function crossings(curve: Float64Array, duration: number): number[] {
    if (curve[1] === 0 && curve[2] === 0 && curve[3] === 0) return [];
    const origin = curve[0]!;
    const local = Float64Array.of(0, curve[1]!, curve[2]!, curve[3]!);
    const { least, greatest } = Cubic.cubicRange(local, 0, 0, duration, 0);
    // Round out the range by the scale of the cubic terms, including cancellation.
    const margin = 16 * Number.EPSILON * duration *
      (Math.abs(local[1]!) +
        duration * (Math.abs(local[2]!) +
        duration * Math.abs(local[3]!)));
    let low = 0;
    let high = rows.length / width;
    while (low < high) {
      const mid = (low + high) >>> 1;
      if (rows[mid * width]! - origin < least - margin) low = mid + 1;
      else high = mid;
    }
    const found: number[] = [];
    for (let at = low * width; at < rows.length; at += width) {
      const level = rows[at]! - origin;
      if (level > greatest + margin) break;
      for (const cut of cubicLevels(local, duration, level)) found.push(cut);
    }
    return found;
  }
  return sourceFollower(
    context,
    number,
    follower,
    [leader],
    crossings,
    ([value], change) => rowPlane(rows, width, column, value!, change),
    interval,
  );
}
