import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftViewRead } from "../../../geometry/loft/IAutoMovieLoftViewRead";
import type { IAutoMovieViewConic } from "../../../geometry/loft/IAutoMovieViewConic";
import { buildNumberConicGeometry } from "../../conic/engineConicPreparation/buildNumberConicGeometry";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";

/**
 * Prepare a native section's conic geometry.
 *
 * Operation and input order are preserved.
 */
export function prepare(
  inputs: IAutoMovieLoftViewRead.IValues,
): IAutoMovieResult<IAutoMovieViewConic.ICurve, IAutoMovieGeometryError, null> {
  const extents: IAutoMovieLoftViewRead.IValues["extents"] = inputs.extents;
  const shoulders: IAutoMovieLoftViewRead.IValues["shoulders"] =
    inputs.shoulders;
  const { curvatures, geometry } = buildNumberConicGeometry(extents, shoulders);
  if (geometry.failure === null) return { success: true, value: geometry };

  // This tuple was computed by this numeric preparation. Do not reread
  // caller-owned extent/shoulder accessors to decorate a failed result.
  // Report the curvature operands without another solve.
  return refuseGeometry(
    "surface",
    "Native value source: " + geometry.failure + "; operands=" + JSON.stringify({ curvatures }),
    { path: "$input.extents", value: curvatures },
  );
}
