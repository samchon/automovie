import type { IAutoMovieConicArc, IAutoMovieConicArcField, IAutoMovieConicFieldJet, IAutoMovieConicHermite, IAutoMovieConicHermiteField } from "@automovie/interface";
import { AutoMovieEngineConicArcField } from "../../../geometry/AutoMovieEngineConicArcField";
import { AutoMovieEngineConicFieldJet } from "../../../geometry/AutoMovieEngineConicFieldJet";

import { projective } from "./projective";
import { direction } from "./direction";

/** Read prepared G2 source partials at the final primal clock. */
export function read(
  patch: IAutoMovieConicHermite.IPatch<IAutoMovieConicFieldJet.IJet>,
  ray: IAutoMovieConicArc.IRay,
): IAutoMovieConicArcField.IReading | IAutoMovieConicArcField.IFailure {
  if (ray.position === "interior" && ray.clock === null)
    return {
      success: false,
      detail:
        "A G2 source reading requires the selected interior log-odds clock.",
    };

  const weights: IAutoMovieConicFieldJet.IJet[] = patch.weights.map(
    (weight: IAutoMovieConicFieldJet.IJet): IAutoMovieConicFieldJet.IJet =>
      AutoMovieEngineConicFieldJet.AD.log(weight),
  );
  const reading: IAutoMovieConicHermiteField.IProjective<IAutoMovieConicFieldJet.IJet> =
    projective(
      AutoMovieEngineConicFieldJet.AD,
      patch,
      weights,
      ray.clock,
      ray.position,
    );
  const tangent: IAutoMovieConicHermiteField.IDirection<IAutoMovieConicFieldJet.IJet> =
    direction(AutoMovieEngineConicFieldJet.AD, patch, reading, ray.position);
  return AutoMovieEngineConicArcField.finish(
    AutoMovieEngineConicArcField.orient(
      AutoMovieEngineConicFieldJet.AD,
      { point: reading.point, tangent: tangent.tangent },
      ray.reverse,
    ),
    ray,
  );
}
