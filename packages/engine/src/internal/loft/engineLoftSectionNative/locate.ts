import type { IAutoMovieViewConic } from "@automovie/interface";
import { AutoMovieEngineLoftAdmissionError } from "../../../geometry/AutoMovieEngineLoftAdmissionError";
import { AutoMovieEngineViewConic } from "../../../geometry/AutoMovieEngineViewConic";

/*
 * Forward the raw requested phase to its one numeric owner, including tiny
 * negative distances.
 */
export function locate(
  geometry: IAutoMovieViewConic.ICurve,
  phi: number,
): IAutoMovieViewConic.IRay {
  const ray: IAutoMovieViewConic.IRay | null = AutoMovieEngineViewConic.read(
    geometry,
    phi,
  );
  if (ray === null)
    throw new AutoMovieEngineLoftAdmissionError(
      "The native source has no admitted phase reading.",
    );
  return ray;
}
