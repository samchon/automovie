import * as testInputs from "@automovie/config/test-inputs";
import type { IAutoMovieFrameOffset, IAutoMovieFrameReference } from "@automovie/interface";

import { turnBy } from "./turnBy";

/**
 * A site seen from inside its body.
 *
 * The outward normals of two sites that touch oppose each other. After half a
 * turn about +Z one of them agrees with the other, and both +Z run the same way.
 */
export function facingInto(site: IAutoMovieFrameReference): IAutoMovieFrameOffset {
  return testInputs.facingInto(turnBy, site);
}
