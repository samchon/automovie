import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieRigJointBall, IAutoMovieVector3 } from "@automovie/interface";

import { BOUND_ROUNDING } from "../staged-motion/BOUND_ROUNDING";
import type { ISwingBorder } from "./ISwingBorder";

/**
 * Prepare a measured border for bounds of the size of a swing, or give `null` where some way out of the middle may
 * pass it more than once or not at all.
 *
 * The border goes around its pole. It goes around the middle as well, once, where the triple product of the axis in
 * the middle, the border and its run stays above 0. That product changes by at most the square of one plus the tilt
 * for a radian of azimuth, so each reading covers the way over which at least half of it is left.
 */
export function prepareSwingBorder(
  { axis, side }: Pick<IAutoMovieRigJointBall, "axis" | "side">,
  border: IAutoMovieRigJointBall.IBorder,
): ISwingBorder | null {
  const { atan2, cos, degrees, hypot, radians, sin } = AutoMovieGeometryMath;
  const { add, addScaled, cross, dot, length, scale } = AutoMovieGeometryVector3;
  const { pole, from, rows } = border;
  const beside: IAutoMovieVector3 = cross(pole, from);
  const parts: readonly IPart[] = rows.map(({ at, most }, index): IPart => {
    const next = rows[(index + 1) % rows.length]!;
    const wide: number = index + 1 < rows.length ? next.at - at : 360 - at + next.at;
    return { at, most, wide, slope: (next.most - most) / wide };
  });
  const read = (part: number, azimuth: number): ISwingBorder.IPlace => {
    const { at, most, slope, wide } = parts[part]!;
    const after: number = azimuth < at ? azimuth + 360 - at : azimuth - at;
    // Rounding can put an end of the part just before its begin.
    const past: number = after > (wide + 360) / 2 ? after - 360 : after;
    const [open, turn]: readonly [number, number] = [radians(most + slope * past), radians(azimuth)];
    const outward: IAutoMovieVector3 = add(scale(from, cos(turn)), scale(beside, sin(turn)));
    const around: IAutoMovieVector3 = add(scale(from, -sin(turn)), scale(beside, cos(turn)));
    const edge: IAutoMovieVector3 = add(scale(pole, cos(open)), scale(outward, sin(open)));
    const wider: IAutoMovieVector3 = add(scale(pole, -sin(open)), scale(outward, cos(open)));
    const run: IAutoMovieVector3 = add(scale(wider, slope), scale(around, sin(open)));
    return {
      edge,
      run,
      angle: atan2(length(cross(axis, edge)), dot(axis, edge)),
      facing: dot(axis, cross(edge, run)),
      tilt: Math.abs(slope),
    };
  };

  let steepest: number = 0;
  let readings: number = 0;
  for (const [part, { at, wide }] of parts.entries())
    for (let past: number = 0; past < wide;) {
      if (++readings > READINGS) return null;
      const { angle, facing, tilt } = read(part, (at + past) % 360);
      if (facing <= 0) return null;
      const speed: number = 1 + tilt;
      const step: number = facing / (2 * speed * speed);
      steepest = Math.max(steepest, hypot(1 / (angle - speed * step), (2 * speed) / facing));
      past += degrees(step);
    }

  const across: IAutoMovieVector3 = cross(axis, side);
  /** Direction in `x` and `y` of the swing that brings the axis toward a place. */
  const toward = (edge: IAutoMovieVector3): { readonly x: number; readonly y: number } => {
    const about: IAutoMovieVector3 = cross(axis, edge);
    const size: number = length(about);
    return { x: dot(about, side) / size, y: dot(about, across) / size };
  };
  return {
    steepest: radians(steepest),
    corners: parts.flatMap(({ at, slope }, part) => {
      const before: IPart = parts.at(part - 1)!;
      return Math.abs(slope - before.slope) > BOUND_ROUNDING ? [toward(read(part, at).edge)] : [];
    }),
    partOf: (azimuth) => {
      const after: number = parts.findIndex(({ at }) => at > azimuth);
      // Behind the last row and before the first one lies the same part.
      return (after <= 0 ? parts.length : after) - 1;
    },
    read,
    slopeAt: (part, azimuth, x, y) => {
      const { edge, run, angle, facing } = read(part, azimuth);
      // `leaves` is the direction at the border in which the way out of the middle goes on.
      const onward: IAutoMovieVector3 = scale(addScaled(edge, axis, -cos(angle)), 1 / sin(angle));
      const leaves: IAutoMovieVector3 = add(scale(axis, -sin(angle)), scale(onward, cos(angle)));
      const square: number = sin(angle) * sin(angle);
      const [out, aside]: readonly [number, number] = [
        radians(1) / angle,
        -(radians(1) * dot(run, leaves) * square) / facing / (angle * angle),
      ];
      const size: number = hypot(x, y);
      return { x: (out * x - aside * y) / size, y: (out * y + aside * x) / size };
    },
  };
}

/** Readings after which a border counts as one that nearly turns back at the middle. A round one takes about thirty. */
const READINGS: number = 1024;

/** The border between two rows, on which the greatest angle changes evenly. */
interface IPart {
  /** Azimuth at which it begins, degrees. */
  readonly at: number;

  /** Greatest angle there, degrees. */
  readonly most: number;

  /** Degrees of azimuth to its end. */
  readonly wide: number;

  /** Change of the greatest angle for one degree of azimuth. */
  readonly slope: number;
}
