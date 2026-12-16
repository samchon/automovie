import type {
  AutoMovieVector2Tuple,
  IAutoMovieFontSegment,
} from "@automovie/interface";

import type { IOutlinePoint } from "./IOutlinePoint";
import { midpoint } from "./midpoint";

/**
 * Turn one contour's on- and off-curve points into closed quadratic segments.
 */
export function quadratics(
  ring: readonly IOutlinePoint[],
): IAutoMovieFontSegment[] {
  const n: number = ring.length;
  const first: IOutlinePoint = ring[0]!;
  const last: IOutlinePoint = ring[n - 1]!;
  let start: AutoMovieVector2Tuple;
  let sequence: readonly IOutlinePoint[];
  if (first.on) {
    start = first.point;
    sequence = ring.slice(1);
  } else if (last.on) {
    start = last.point;
    sequence = ring.slice(0, n - 1);
  } else {
    start = midpoint(last.point, first.point);
    sequence = ring;
  }

  const segments: IAutoMovieFontSegment[] = [];
  function push(
    from: AutoMovieVector2Tuple,
    control: AutoMovieVector2Tuple,
    to: AutoMovieVector2Tuple,
  ): void {
    if (
      from[0] === to[0] &&
      from[1] === to[1] &&
      control[0] === to[0] &&
      control[1] === to[1]
    )
      return;
    segments.push({ start: [...from], control: [...control], end: [...to] });
  }
  let current: AutoMovieVector2Tuple = start;
  let pending: AutoMovieVector2Tuple | null = null;
  for (const entry of [...sequence, { point: start, on: true }]) {
    if (entry.on) {
      push(current, pending ?? midpoint(current, entry.point), entry.point);
      current = entry.point;
      pending = null;
    } else if (pending === null) pending = entry.point;
    else {
      const implied: AutoMovieVector2Tuple = midpoint(pending, entry.point);
      push(current, pending, implied);
      current = implied;
      pending = entry.point;
    }
  }
  return segments;
}
