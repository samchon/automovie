import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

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
  const zero: Vector = { x: 0, y: 0, z: 0 };
  const all: Vector = V.subtract(
    V.scale(V.subtract(acceleration, gravity), mass),
    force,
  );
  const length: number = V.length(all);
  // Scale the summands before addition. Two finite terms may have an
  // unrepresentable sum even though the residual is well resolved.
  const forceNoise = mass * (ROUNDING * V.length(acceleration) +
    ROUNDING * V.length(gravity)) + ROUNDING * V.length(force);
  const turned: Vector = V.subtract(turning, moment);
  const about: Vector = V.length(turned) <= ROUNDING * V.length(turning) + ROUNDING * V.length(moment)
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
    const axis = V.normalize(all);
    const unit = { x: about.x / scale, y: about.y / scale, z: about.z / scale };
    const arm = V.cross(axis, unit);
    const ratio = scale / length;
    const shift = ratio === Infinity
      ? { x: arm.x * scale / length, y: arm.y * scale / length, z: arm.z * scale / length }
      : V.scale(arm, ratio);
    return { force: all, moment: about, shift, twist: V.dot(axis, unit) * scale };
  }
  return {
    force: all,
    moment: about,
    shift: V.scale(V.cross(all, about), 1 / square),
    twist: V.dot(all, about) / length,
  };
}
