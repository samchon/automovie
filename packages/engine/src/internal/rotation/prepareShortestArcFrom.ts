import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { prepareShortestArcTurn } from "./prepareShortestArcTurn";

/**
 * Fixed-source shortest-arc preparation for repeated target directions.
 *
 * Normalize and own one source direction, then compute every requested
 * target's shortest arc through the direct function's same core. The caller
 * supplies finite vectors as in the direct entry; named input refusal
 * belongs to aimRotation. Changing the original source afterward does not
 * alter this explicit snapshot. Zero/parallel/antiparallel inputs retain the
 * direct identity/perpendicular convention.
 *
 * The direct normalization is target-independent, so its completed vector
 * serves the same cross/dot/atan2 and axis-angle core for every separately
 * normalized target. Setup and each query use constant work; one closure owns
 * the source vector until caller release. No prior target, angle or
 * quaternion is retained, and direct calls keep live source normalization.
 */
export function prepareShortestArcFrom(
  source: IAutoMovieVector3,
): (target: IAutoMovieVector3) => IAutoMovieQuaternion {
  const turn: (to: IAutoMovieVector3) => IAutoMovieQuaternion =
    prepareShortestArcTurn(AutoMovieEngineVector3.normalize(source));
  return (target: IAutoMovieVector3): IAutoMovieQuaternion =>
    turn(AutoMovieEngineVector3.normalize(target));
}
