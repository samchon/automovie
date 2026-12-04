import type { IAutoMovieViewConic } from "@automovie/interface";
import { AutoMovieEngineLoftAdmissionError } from "../../../geometry/AutoMovieEngineLoftAdmissionError";
import { AutoMovieEngineViewConic } from "../../../geometry/AutoMovieEngineViewConic";

import { cartesian } from "./cartesian";

/*
 * Share one caller-owned numeric station without changing this capability's
 * admission.
 */
export function pointFrom(
  geometry: IAutoMovieViewConic.ICurve,
): (phi: number) => [number, number] {
  if (geometry.failure !== null)
    throw new AutoMovieEngineLoftAdmissionError(
      `Native value source: ${geometry.failure}`,
    );
  return (phi: number): [number, number] => {
    const ray: Pick<IAutoMovieViewConic.IRay, "point" | "quarter"> | null =
      AutoMovieEngineViewConic.point(geometry, phi);
    if (ray === null)
      throw new AutoMovieEngineLoftAdmissionError(
        "The native source has no admitted phase reading.",
      );
    const p: [number, number] = cartesian(ray);
    const size: number = Math.hypot(p[0], p[1]);
    if (size <= 0)
      throw new AutoMovieEngineLoftAdmissionError(
        "The native primal point has no positive norm.",
      );
    return p;
  };
}
