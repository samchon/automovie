import type { IAutoMovieHumanFootMalleolusBump } from "@automovie/interface";

import { HUMAN_FOOT_MALLEOLUS_BUMP_WINDOW } from "../../../internal/foot/foot-malleolus-bump/HUMAN_FOOT_MALLEOLUS_BUMP_WINDOW";
import { humanFootMalleolusBumpOf } from "../../../internal/foot/foot-malleolus-bump/humanFootMalleolusBumpOf";

/**
 * The profile of a malleolus's relief window: the bump's height net.
 *
 * A malleolus moves skin outward along the foot's lateral (or medial)
 * direction by a bump of the named prominence over a window of
 * {@link WINDOW} radii either side of its centre. The net is a 9 by 9 grid of
 * the product of a one-dimensional profile `[0, 0, 0, 0.6, 1, 0.6, 0, 0, 0]`
 * whose three outer values on each side are zero, so the window's height,
 * slope and curvature vanish at its edge (a C2 edge) and the relief needs no
 * seam. The profile's peak after the loft's cubic interpolation of the net is
 * {@link PEAK} of its centre value, so the gain that gives a stated
 * prominence is the prominence over {@link PEAK}.
 */
export namespace AutoMovieHumanFootMalleolusBump {
  /** A window's half reach, in malleolus radii. Convention. */
  export const WINDOW = HUMAN_FOOT_MALLEOLUS_BUMP_WINDOW;

  /**
   * The net of a bump of a stated prominence.
   *
   * @param prominence The bump's greatest height, mm.
   */
  export function of(
    prominence: number,
  ): IAutoMovieHumanFootMalleolusBump.IBump {
    return humanFootMalleolusBumpOf(prominence);
  }
}
