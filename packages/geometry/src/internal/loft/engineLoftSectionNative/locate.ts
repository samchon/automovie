import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometryViewConic } from "../../../geometry/curve/AutoMovieGeometryViewConic";
import type { IAutoMovieViewConic } from "../../../geometry/loft/IAutoMovieViewConic";
import * as AutoMovieGeometryResultOperations from "../../../operations/AutoMovieGeometryResultOperations";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

/** Read the ray of a conic curve at a raw phase. */
export function locate(
  geometry: IAutoMovieViewConic.ICurve,
  phi: number,
): IAutoMovieResult<IAutoMovieViewConic.IRay, IAutoMovieGeometryError, null> {
  const ray: IAutoMovieViewConic.IRay | null = AutoMovieGeometryViewConic.read(
    geometry,
    phi,
  );
  return ray === null
    ? refuseGeometry(
        "surface",
        "The native source has no admitted phase reading.",
        { path: "$input.phase", value: phi },
      )
    : { success: true, value: ray };
}
