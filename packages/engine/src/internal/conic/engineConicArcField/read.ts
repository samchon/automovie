import type { IAutoMovieConicArc, IAutoMovieConicArcField, IAutoMovieConicFieldJet } from "@automovie/interface";
import { AutoMovieEngineConicFieldJet } from "../../../geometry/AutoMovieEngineConicFieldJet";

import { weight } from "./weight";
import { evaluate } from "./evaluate";
import { orient } from "./orient";
import { finish } from "./finish";

/** Read quadratic source partials at an already selected numeric clock. */
export function read(
  extents: readonly [
    IAutoMovieConicFieldJet.IJet,
    IAutoMovieConicFieldJet.IJet,
  ],
  shoulder: IAutoMovieConicFieldJet.IJet,
  ray: IAutoMovieConicArc.IRay,
): IAutoMovieConicArcField.IReading | IAutoMovieConicArcField.IFailure {
  if (
    ray.native === null ||
    extents[0][0] <= 0 ||
    extents[1][0] <= 0 ||
    shoulder[0] <= 0 ||
    shoulder[0] >= 1
  )
    return {
      success: false,
      detail:
        "Raw conic reading requires supplied source jets and a selected native clock.",
    };

  const a: IAutoMovieConicFieldJet.IJet = extents[ray.reverse ? 1 : 0];
  const b: IAutoMovieConicFieldJet.IJet = extents[ray.reverse ? 0 : 1];
  const geometry: IAutoMovieConicArcField.IGeometry<IAutoMovieConicFieldJet.IJet> =
    evaluate(
      AutoMovieEngineConicFieldJet.AD,
      a,
      b,
      weight(AutoMovieEngineConicFieldJet.AD, shoulder),
      AutoMovieEngineConicFieldJet.AD.constant(ray.native),
    );
  return finish(
    orient(AutoMovieEngineConicFieldJet.AD, geometry, ray.reverse),
    ray,
  );
}
