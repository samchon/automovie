import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieAxisDirection } from "../../../geometry/curve/IAutoMovieAxisDirection";
import { AutoMovieGeometryAxisDirection } from "../../../geometry/primitive/AutoMovieGeometryAxisDirection";
import { hypotBinary64 } from "../../binary64/binary64Operations";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import { refuseZeroDirection } from "./refuseZeroDirection";

/** Square an authored chart direction to the first unit tangent of a path. */
export function admitStartDirection(
  name: string,
  direction: AutoMovieVector3Tuple,
  tangent: AutoMovieVector3Tuple,
): IAutoMovieResult<AutoMovieVector3Tuple, IAutoMovieGeometryError, null> {
  const zero = refuseZeroDirection(name, direction);
  if (zero !== null) return zero;
  const projected: IAutoMovieAxisDirection.IProjection =
    AutoMovieGeometryAxisDirection.project(
      direction,
      tangent,
      hypotBinary64(direction[0], direction[1], direction[2]),
    );
  if (
    projected.normalNorm === Infinity ||
    projected.normalNorm <= 1e-9 * projected.targetNorm
  )
    return refuseGeometry("surface", `${name} relative normal projection ${projected.normalNorm / projected.targetNorm} must exceed 1e-9 for direction conditioning`, {
      path: `$input.${name}`,
      value: direction,
    });
  return {
    success: true,
    value: AutoMovieGeometryAxisDirection.unit(
      projected.vector,
      projected.normalNorm,
    ),
  };
}
