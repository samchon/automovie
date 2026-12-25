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
  const terms: number = mass * (V.length(acceleration) +
    V.length(gravity)) +
    V.length(force);
  const length: number = V.length(all);
  const turned: Vector = V.subtract(turning, moment);
  const about: Vector = V.length(turned) <= ROUNDING * (V.length(turning) + V.length(moment))
    ? zero
    : turned;
  if (length <= ROUNDING * terms)
    return { force: zero, moment: about, shift: zero, twist: 0 };
  return {
    force: all,
    moment: about,
    shift: V.scale(V.cross(all, about), 1 / (length * length)),
    twist: V.dot(all, about) / length,
  };
}
