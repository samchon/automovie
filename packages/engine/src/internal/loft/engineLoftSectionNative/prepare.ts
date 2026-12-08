import type {
  IAutoMovieLoftViewRead,
  IAutoMovieViewConic,
} from "@automovie/interface";

import { AutoMovieEngineConicFieldJet } from "../../../geometry/AutoMovieEngineConicFieldJet";
import { AutoMovieEngineConicPreparation } from "../../../geometry/AutoMovieEngineConicPreparation";

/**
 * Prepare a native section's conic geometry.
 *
 * Operation and input order are preserved.
 */
export function prepare(
  inputs: IAutoMovieLoftViewRead.IValues,
): IAutoMovieViewConic.ICurve {
  const extents: IAutoMovieLoftViewRead.IValues["extents"] = inputs.extents;
  const shoulders: IAutoMovieLoftViewRead.IValues["shoulders"] =
    inputs.shoulders;
  const curvatures: [number, number, number, number] =
    AutoMovieEngineConicPreparation.curvatures(
      AutoMovieEngineConicFieldJet.NUMBER,
      inputs.extents,
      inputs.shoulders,
    );
  const geometry: IAutoMovieViewConic.ICurve =
    AutoMovieEngineConicPreparation.geometry(
      AutoMovieEngineConicFieldJet.NUMBER,
      extents,
      shoulders,
      curvatures,
    );
  if (geometry.failure === null) return geometry;

  // This tuple was computed by this numeric preparation. Do not reread
  // caller-owned extent/shoulder accessors to decorate a failed result.
  // Report the curvature operands without another solve.
  return {
    ...geometry,
    failure: geometry.failure + "; operands=" + JSON.stringify({ curvatures }),
  };
}
