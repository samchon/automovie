import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieCoreSolidVector } from "../../geometry/solid/AutoMovieCoreSolidVector";
import { refuseGeometry } from "../geometry-result/refuseGeometry";

/** A contracted pole needs its closure owner even on an untrimmed grid. */
export function gridSolidMeshRegular(
  jet: Pick<IAutoMovieSolidSurface.IJet, "u" | "v">,
): IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> | undefined {
  if (
    AutoMovieCoreSolidVector.norm(AutoMovieCoreSolidVector.cross(jet.u, jet.v)) <=
    0
  )
    return refuseGeometry("mesh", "face grid needs regular representable chart jets; a contracted pole needs its closure owner");
  return undefined;
}
