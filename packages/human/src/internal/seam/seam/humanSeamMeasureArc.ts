import type {
  IAutoMovieArcLengthJet,
  IAutoMovieHumanSeamConstruction,
} from "@automovie/interface";

import { humanSeamAngle } from "./humanSeamAngle";
import { humanSeamNorm } from "./humanSeamNorm";
import { humanSeamSub } from "./humanSeamSub";

/**
 * Readings between two curve pieces meeting at a point: gap, angle between
 * their unit tangents and the length of the difference of their curvature
 * vectors. Both jets run in the same direction through the point.
 */
export function humanSeamMeasureArc(
  before: IAutoMovieArcLengthJet,
  after: IAutoMovieArcLengthJet,
): IAutoMovieHumanSeamConstruction.IMeasure {
  return {
    gap: humanSeamNorm(humanSeamSub(after.point, before.point)),
    angle: humanSeamAngle(before.tangent, after.tangent),
    curvature: humanSeamNorm(humanSeamSub(after.curvature, before.curvature)),
  };
}
