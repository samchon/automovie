import type { IAutoMovieFrameOffset, IAutoMovieFrameReference } from "@automovie/interface";

import { offsetFrom } from "./offsetFrom";
import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";
import { turnBy } from "./turnBy";

/**
 * A site seen from inside its body.
 *
 * The outward normals of two sites that touch oppose each other. After half a
 * turn about +Z one of them agrees with the other, and both +Z run the same way.
 */
export function facingInto(site: IAutoMovieFrameReference): IAutoMovieFrameOffset {
  return offsetFrom(site, TRIAL_ORIGIN.position, turnBy("z", 180));
}
