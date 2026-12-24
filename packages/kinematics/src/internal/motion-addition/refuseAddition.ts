import type { AutoMovieStagingFindingKind, IAutoMovieCompilerRegistry, IAutoMovieResult } from "@automovie/interface";

import { refuseWay } from "../path-laying/refuseWay";

/** Refuse one addition, or one manner whose spread is drawn, by the number of its statement. */
export function refuseAddition(
  statement: number,
  finding: Parameters<typeof refuseWay>[1],
): IAutoMovieResult.IFailure<null, IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>> {
  return refuseWay("AutoMovieKinematicsMotionAddition.add", finding, ["statements", statement]);
}
