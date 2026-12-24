import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

/** A contracted pole needs its closure owner even on an untrimmed grid. */
export function gridSolidMeshRegular(
  jet: Pick<IAutoMovieSolidSurface.IJet, "u" | "v">,
): IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> | undefined {
  if (
    AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.cross(jet.u, jet.v)) <=
    0
  )
    return refuseGeometry("mesh", "face grid needs regular representable chart jets; a contracted pole needs its closure owner");
  return undefined;
}
