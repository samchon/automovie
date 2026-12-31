import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IContactWrench } from "./IContactWrench";

/** Rounding of a sum of a few products. */
const ROUNDING: number = 64 * Number.EPSILON;

/**
 * Take from the motion of a mass what its contacts have to give.
 *
 * By Newton and Euler the contacts give `R = m (a - g) - F` and, about the centre,
 * `M = H' - M_F`. A force and a moment together act along one line, which passes the
 * centre at `(R x M) / |R|^2`, with a turn about it left over. A force or a moment as
 * small as the rounding of its terms is 0.
 */
export function readContactWrench(
  { mass, gravity, acceleration, turning, force, moment }: Pick<
    AutoMovieKinematicsMassSupport.IProps,
    "mass" | "gravity" | "acceleration" | "turning" | "force" | "moment"
  >,
): IContactWrench {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const all: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(acceleration, gravity), mass),
    force,
  );
  const length: number = AutoMovieGeometryVector3.length(all);
  // Scale the summands before addition. Two finite terms may have an
  // unrepresentable sum even though the residual is well resolved.
  const forceNoise = mass * (ROUNDING * AutoMovieGeometryVector3.length(acceleration) +
    ROUNDING * AutoMovieGeometryVector3.length(gravity)) + ROUNDING * AutoMovieGeometryVector3.length(force);
  const turned: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(turning, moment);
  const about: IAutoMovieVector3 = AutoMovieGeometryVector3.length(turned) <= ROUNDING * AutoMovieGeometryVector3.length(turning) + ROUNDING * AutoMovieGeometryVector3.length(moment)
    ? zero
    : turned;
  if (length < Infinity && length <= forceNoise)
    return { force: zero, moment: about, shift: zero, twist: 0 };
  if (about === zero) return { force: all, moment: about, shift: zero, twist: 0 };
  // Preserve the ordinary arithmetic where both the squared length and
  // the three products are representable. Otherwise separate direction
  // and magnitude so scaling the wrench cannot erase its lever arm.
  const square = length * length;
  const scale = Math.max(Math.abs(about.x), Math.abs(about.y), Math.abs(about.z));
  const normal = Number.MIN_VALUE / Number.EPSILON;
  if (square < normal || square === Infinity || length * scale < normal ||
      scale > Number.MAX_VALUE / 3 / length) {
    const axis = AutoMovieGeometryVector3.normalize(all);
    const unit = { x: about.x / scale, y: about.y / scale, z: about.z / scale };
    const arm = AutoMovieGeometryVector3.cross(axis, unit);
    const ratio = scale / length;
    const shift = ratio === Infinity
      ? { x: arm.x * scale / length, y: arm.y * scale / length, z: arm.z * scale / length }
      : AutoMovieGeometryVector3.scale(arm, ratio);
    return { force: all, moment: about, shift, twist: AutoMovieGeometryVector3.dot(axis, unit) * scale };
  }
  return {
    force: all,
    moment: about,
    shift: AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.cross(all, about), 1 / square),
    twist: AutoMovieGeometryVector3.dot(all, about) / length,
  };
}
