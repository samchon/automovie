import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IJointLaw } from "../articulated-rig/IJointLaw";
import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { squareOf } from "../scalar-arithmetic/squareOf";
import {
  addScaled,
  cross,
  dot,
  length,
  scale,
  subtract,
} from "../vectors/vector3";
import type { ILineDrive } from "./ILineDrive";
import { holdsLineTurn } from "./holdsLineTurn";
import { lineTurn } from "./lineTurn";

/**
 * Intersect a revolving arm endpoint's circle with a sphere about a translating anchor.
 * Choose the branch through the resting endpoint, then bound the chord between
 * knots by its endpoint segment and the circular arc's interpolation error. The same bound
 * holds the turn itself through {@link holdsLineTurn}.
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
  const rows: IJointLaw.IRow[] = [{ leader: 0, follower: 0 }];
  const endAngle: number = lineTurn(drive, travel);
  const endVector: IAutoMovieVector3 = vectorAt(travel, endAngle);
  append(0, 0, rest, span, travel, endAngle, endVector, length(endVector));
  return { rows, drive };

  function vectorAt(at: number, angle: number): IAutoMovieVector3 {
    return addScaled(
      addScaled(addScaled(base, direction, at), u, -cosBinary64(angle)),
      v,
      -sinBinary64(angle),
    );
  }

  /** How fast the length changes with the turn at a knot, times the length. */
  function leverAt(at: number, angle: number): number {
    return Math.abs(
      (drive.transverse + at * drive.across) * cosBinary64(angle) -
        (drive.initial + at * drive.along) * sinBinary64(angle),
    );
  }

  function append(
    lo: number,
    a: number,
    left: IAutoMovieVector3,
    leftLen: number,
    hi: number,
    b: number,
    right: IAutoMovieVector3,
    rightLen: number,
  ): void {
    const chord = subtract(right, left);
    const square = dot(chord, chord);
    const t = square ? Math.min(1, Math.max(0, -dot(chord, left) / square)) : 0;
    const near = length(addScaled(left, chord, t));
    const far = Math.max(leftLen, rightLen);
    // The second derivative of the line vector in local interval time is
    // bounded by r * (b-a)^2. The linearly translating anchor contributes no curvature.
    const error = r * squareOf(b - a) / 8;
    const turn: number = Math.abs(b - a);
    if (near - error >= target - radius && far + error <= target + radius && holdsLineTurn({
      extent: Math.max(Math.abs(drive.initial + lo * drive.along), Math.abs(drive.transverse + lo * drive.across)),
      kept: span,
      sweep: turn,
      travel: hi - lo,
      reach: r,
      lever: Math.max(leverAt(lo, a) / leftLen, leverAt(hi, b) / rightLen),
      shortest: near - error,
      // The knots keep the resting length, which may differ from the stated one.
      miss: Math.max(span - (near - error), far + error - span),
    })) {
      rows.push({ leader: hi, follower: b * (180 / Math.PI) });
      return;
    }
    const mid = lo + (hi - lo) / 2;
    if (mid <= lo || mid >= hi || Math.abs(rightLen - target) >= radius)
      throw new RangeError("Cannot certify the line length to its radius and the turn to its limit");
    const angle = lineTurn(drive, mid);
    const middle = vectorAt(mid, angle);
    const middleLen = length(middle);
    append(lo, a, left, leftLen, mid, angle, middle, middleLen);
    append(mid, angle, middle, middleLen, hi, b, right, rightLen);
  }
}
