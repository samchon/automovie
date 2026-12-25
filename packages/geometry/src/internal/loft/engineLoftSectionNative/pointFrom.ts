import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometryViewConic } from "../../../geometry/curve/AutoMovieGeometryViewConic";
import type { IAutoMovieLoftSectionNative } from "../../../geometry/loft/IAutoMovieLoftSectionNative";
import type { IAutoMovieViewConic } from "../../../geometry/loft/IAutoMovieViewConic";
import * as AutoMovieGeometryLoftSectionNativeOperations from "../../../operations/AutoMovieGeometryLoftSectionNativeOperations";
import * as AutoMovieGeometryResultOperations from "../../../operations/AutoMovieGeometryResultOperations";
import { hypotBinary64 } from "../../binary64/binary64Operations";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const cartesian = AutoMovieGeometryLoftSectionNativeOperations.cartesian;

/** Prepare the point reader of prepared conic geometry. */
export function pointFrom(
  geometry: IAutoMovieViewConic.ICurve,
): IAutoMovieLoftSectionNative.Reader<AutoMovieVector2Tuple> {
  if (geometry.failure !== null) {
    const failure: IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> =
      refuseGeometry("surface", `Native value source: ${geometry.failure}`);
    return (): IAutoMovieResult<AutoMovieVector2Tuple, IAutoMovieGeometryError, null> => failure;
  }
  return (
    phi: number,
  ): IAutoMovieResult<AutoMovieVector2Tuple, IAutoMovieGeometryError, null> => {
    const ray: Pick<IAutoMovieViewConic.IRay, "point" | "quarter"> | null =
      AutoMovieGeometryViewConic.point(geometry, phi);
    if (ray === null)
      return refuseGeometry(
        "surface",
        "The native source has no admitted phase reading.",
        { path: "$input.phase", value: phi },
      );
    const p: [number, number] = cartesian(ray);
    const size: number = hypotBinary64(p[0], p[1]);
    if (size <= 0)
      return refuseGeometry(
        "surface",
        "The native primal point has no positive norm.",
        { path: "$input.point", value: p },
      );
    return { success: true, value: p };
  };
}
