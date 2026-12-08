import type {
  IAutoMovieLoftSectionPhase,
  IAutoMovieViewConic,
} from "@automovie/interface";

import { AutoMovieEngineLoftAdmissionError } from "../../../geometry/AutoMovieEngineLoftAdmissionError";
import type { Direction } from "./Direction";
import { locate } from "./locate";
import { polarPhase } from "./polarPhase";
import { direction } from "./types/direction";

/** Prepare the phase reader of prepared conic geometry. */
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
