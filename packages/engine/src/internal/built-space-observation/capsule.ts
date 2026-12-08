import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IInterval } from "../built-space-slice/IInterval";
import type { ILinear } from "./ILinear";
import { between } from "./between";
import { disc } from "./disc";
import { hull } from "./hull";
import { meet } from "./meet";

/**
 * The open parameter interval where the line `from + t direction` is nearer
 * than `radius` in plan to the segment from `p` to `q`, or null when it never
 * is. The set is convex, so it is the hull of the parts near either end and
 * the part over the segment's own span.
 */
export function capsule(
  from: IAutoMovieVector3,
  direction: IAutoMovieVector3,
  p: IAutoMovieVector3,
  q: IAutoMovieVector3,
  radius: number,
): IInterval | null {
  const parts: (IInterval | null)[] = [
    disc(from, direction, p, radius),
    disc(from, direction, q, radius),
  ];
  const ex: number = q.x - p.x;
  const ez: number = q.z - p.z;
  const square: number = ex * ex + ez * ez;
  if (square > 0) {
    const length: number = Math.sqrt(square);
    const rx: number = from.x - p.x;
    const rz: number = from.z - p.z;
    // Signed distance across the segment's line, and travel along it.
    const across: ILinear = {
      start: (ex * rz - ez * rx) / length,
      rate: (ex * direction.z - ez * direction.x) / length,
    };
    const along: ILinear = {
      start: (ex * rx + ez * rz) / length,
      rate: (ex * direction.x + ez * direction.z) / length,
    };
    parts.push(
      meet(between(across, -radius, radius), between(along, 0, length)),
    );
  }
  return hull(parts);
}
