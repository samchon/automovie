import type {
  IAutoMovieHumanCanonicalBody,
  IAutoMoviePose,
} from "@automovie/interface";

import { humanCanonicalBodyPlacer } from "./humanCanonicalBodyPlacer";

/**
 * Place the original Human joints under a canonical rig pose. Each joint's
 * rest offset follows the world rotation and translation of its carrier.
 * Placements use canonical world axes and metres.
 *
 * @param body The canonical body returned by prepare.
 * @param pose The pose of that body's skeleton in the canonical clinical
 *   axes.
 * @returns Current joint centres and carrier rotations in body.joints order.
 */
export function humanCanonicalBodyPlace(
  body: IAutoMovieHumanCanonicalBody.IBody,
  pose: IAutoMoviePose,
): IAutoMovieHumanCanonicalBody.IPlacement[] {
  return humanCanonicalBodyPlacer(body)(pose);
}
