import { squareOf } from "../scalar-arithmetic/squareOf";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IJointLaw } from "../articulated-rig/IJointLaw";
import {
  addScaled,
  cross,
  dot,
  length,
  scale,
  subtract,
} from "../vectors/vector3";
import type { ILineDrive } from "./ILineDrive";
import { lineTurn } from "./lineTurn";
import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";

/**
 * Intersect a revolving arm endpoint's circle with a sphere about a translating anchor.
 * Choose the branch through the resting endpoint, then bound the chord between
 * knots by its endpoint segment and the circular arc's interpolation error.
 */
export function lineTransmission(
  axis: IAutoMovieVector3, arm: IAutoMovieVector3, start: IAutoMovieVector3,
  direction: IAutoMovieVector3, travel: number, radius: number, stated?: number,
): { rows: IJointLaw.IRow[]; drive: ILineDrive } {
  const axial = scale(axis, dot(axis, arm));
  const u = subtract(arm, axial);
  const v = cross(axis, u);
  const r = length(u);
  const base = subtract(start, axial);
  const rest = subtract(start, arm);
  const span = length(rest);
  const target = stated ?? span;
  const drive: ILineDrive = {
    initial: dot(u, base),
    transverse: dot(v, base),
    along: dot(u, direction),
    across: dot(v, direction),
    rise: dot(direction, base),
  };
  if (
    !drive.transverse ||
    r <= 0 ||
    travel <= 0 ||
    target <= 0 ||
    Math.abs(target - span) >= radius
  )
    throw new RangeError("A taut line needs a distinct resting branch");
  const rows: IJointLaw.IRow[] = [
    { leader: 0, follower: 0 },
  ];
  append(0, 0, rest, travel, lineTurn(drive, travel));
  return { rows, drive };

  function append(
    lo: number,
    a: number,
    left: IAutoMovieVector3,
    hi: number,
    b: number,
  ): IAutoMovieVector3 {
    const right = addScaled(
      addScaled(addScaled(base, direction, hi), u, -cosBinary64(b)),
      v,
      -sinBinary64(b),
    );
    const chord = subtract(right, left);
    const square = dot(chord, chord);
    const t = square ? Math.min(1, Math.max(0, -dot(chord, left) / square)) : 0;
    const near = length(addScaled(left, chord, t));
    const far = Math.max(length(left), length(right));
    // The second derivative of the line vector in local interval time is
    // bounded by r * (b-a)^2. The linearly translating anchor contributes no curvature.
    const error = r * squareOf(b - a) / 8;
    if (near - error >= target - radius && far + error <= target + radius) {
      rows.push({ leader: hi, follower: b * (180 / Math.PI) });
      return right;
    }
    const mid = lo + (hi - lo) / 2;
    if (mid <= lo || mid >= hi || Math.abs(length(right) - target) >= radius)
      throw new RangeError("Cannot certify the line length to its radius");
    const angle = lineTurn(drive, mid);
    const half = append(lo, a, left, mid, angle);
    return append(mid, angle, half, hi, b);
  }
}
