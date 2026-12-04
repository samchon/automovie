import type { IAutoMovieLoftSectionPhase, IAutoMovieViewConic } from "@automovie/interface";
import { AutoMovieEngineLoftAdmissionError } from "../../../geometry/AutoMovieEngineLoftAdmissionError";

import type { Direction } from "./Direction";
import { locate } from "./locate";
import { direction } from "./types/direction";
import { polarPhase } from "./polarPhase";

/*
 * Share one caller-owned numeric station without changing this capability's
 * admission.
 */
export function phaseFrom(
  geometry: IAutoMovieViewConic.ICurve,
): (phi: number) => IAutoMovieLoftSectionPhase {
  if (geometry.failure !== null)
    throw new AutoMovieEngineLoftAdmissionError(
      `Native value source: ${geometry.failure}`,
    );
  return (phi: number): IAutoMovieLoftSectionPhase => {
    const ray: IAutoMovieViewConic.IRay = locate(geometry, phi);
    const at: Direction = direction(ray);
    return polarPhase(at, ray.radial);
  };
}
