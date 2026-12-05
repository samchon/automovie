import type { IAutoMovieViewConic } from "@automovie/interface";
import { AutoMovieEngineLoftAdmissionError } from "../../../../geometry/AutoMovieEngineLoftAdmissionError";

import type { Direction } from "../Direction";
import { cartesian } from "../cartesian";

/**
 * Read a ray's direction with exact quarter rotations.
 *
 * The native inverse has already restored its reflection.
 */
export function direction(ray: IAutoMovieViewConic.IRay): Direction {
  const p: [number, number] = cartesian(ray);
  const size: number = Math.hypot(p[0], p[1]);
  if (size <= 0)
    throw new AutoMovieEngineLoftAdmissionError(
      "The native primal point has no positive norm.",
    );
  const radial: [number, number] = [p[0] / size, p[1] / size];
  return { p, radial, turn: [-radial[1], radial[0]] };
}
