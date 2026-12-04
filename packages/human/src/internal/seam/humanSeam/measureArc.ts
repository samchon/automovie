import type { IAutoMovieArcLengthJet, IAutoMovieHumanSeamConstruction } from "@automovie/interface";

import { angle } from "./angle";
import { sub } from "./sub";
import { norm } from "./norm";

export function measureArc(
  before: IAutoMovieArcLengthJet,
  after: IAutoMovieArcLengthJet,
): IAutoMovieHumanSeamConstruction.IMeasure {
  return {
    gap: norm(sub(after.point, before.point)),
    angle: angle(before.tangent, after.tangent),
    curvature: norm(sub(after.curvature, before.curvature)),
  };
}
