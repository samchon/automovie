import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanJointTransition,
} from "@automovie/interface";

import { humanJointTransitionEvaluate } from "./humanJointTransitionEvaluate";

/**
 * A transition's half width toward a point.
 *
 * @param sectors The transition's profile.
 * @param r The point from the plane's point, metres.
 * @returns The half width in that sector, metres.
 */
export function humanJointTransitionHalf(
  sectors: IAutoMovieHumanJointTransition.ISectors,
  r: AutoMovieVector3Tuple,
): number {
  const phi: number = Math.atan2(
    AutoMovieEngineSolidVector.dot(r, sectors.v),
    AutoMovieEngineSolidVector.dot(r, sectors.u),
  );
  return Math.min(
    sectors.most,
    Math.max(sectors.least, humanJointTransitionEvaluate(sectors.terms, phi)),
  );
}
