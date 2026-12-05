import type { IAutoMovieMotionHumanBody, AutoMovieHumanSide } from "@automovie/interface";

import type { IAbduction as IHumanForceTrunkAbduction } from "./IAbduction";
import { abductionOf as humanForceTrunkAbductionOf } from "./abductionOf";
import { reach as humanForceTrunkReach } from "./reach";

/**
 * Prepare the trunk's side-bending range toward a side: the spine's and the
 * chest's ranges from upright to their ends on that side, together.
 * Parameter body: The body.
 * Returns: The reader of the range, degrees, by the side bent toward.
 */
export function prepareRange(
  body: Pick<IAutoMovieMotionHumanBody, "bones">,
): (side: AutoMovieHumanSide) => number {
  const spine: IHumanForceTrunkAbduction | null = humanForceTrunkAbductionOf(body, "spine");
  const chest: IHumanForceTrunkAbduction | null = humanForceTrunkAbductionOf(body, "chest");
  return (side: AutoMovieHumanSide): number =>
    (spine === null ? 0 : humanForceTrunkReach(spine, side)) +
    (chest === null ? 0 : humanForceTrunkReach(chest, side));
}
