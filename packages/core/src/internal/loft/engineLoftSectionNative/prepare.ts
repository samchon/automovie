import type {
  IAutoMovieGeometryError,
  IAutoMovieLoftViewRead,
  IAutoMovieResult,
  IAutoMovieViewConic,
} from "@automovie/interface";

import { AutoMovieCoreConicFieldJet } from "../../../geometry/curve/AutoMovieCoreConicFieldJet";
import { AutoMovieCoreConicPreparation } from "../../../geometry/curve/AutoMovieCoreConicPreparation";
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
  const curvatures: [number, number, number, number] =
    AutoMovieCoreConicPreparation.curvatures(
      AutoMovieCoreConicFieldJet.NUMBER,
      inputs.extents,
      inputs.shoulders,
    );
  const geometry: IAutoMovieViewConic.ICurve =
    AutoMovieCoreConicPreparation.geometry(
      AutoMovieCoreConicFieldJet.NUMBER,
      extents,
      shoulders,
      curvatures,
    );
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
